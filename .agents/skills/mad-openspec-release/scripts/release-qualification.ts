import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, realpathSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {git, repository} from './release-preparation-git.ts';
import {sha256} from './release-preparation-edits.ts';
import {
  archiveBytes, confirmation, hasEvidence, qualificationReport, readAttempt, reviewEvidence, verifiedProvenance,
  verifyQualificationReport,
} from './release-qualification-evidence.ts';
import type {Attempt, Confirmation, PlatformEvidence, SavedAttempt} from './release-qualification-evidence.ts';
import {
  checkSource, cleanCheckout, evidenceFile, fileHash, isolatedEnvironment, json, outside, runner, sha512,
  sourceEvidence, verifyHash, writeEvidence,
} from './release-qualification-source.ts';

const packagePath = 'node_modules/mad-openspec/dist';
const inspection = 'scripts/inspection';
const releaseEntry = 'bin/mad-openspec.js';

function directory(path: string) {
  const full = outside(path);
  if (realpathSync(full) !== full) throw Error('Use the physical attempt directory path.');
  return full;
}

function workspace() {
  const parent = realpathSync(process.platform === 'darwin' ? '/private/tmp' : tmpdir());
  const work = mkdtempSync(outside(join(parent, 'mq-')));
  return {work, env: isolatedEnvironment(work)};
}

function runJsonLine(output: string, prefix = '') {
  const line = output.trimEnd().split('\n').at(-1);
  if (!line?.startsWith(prefix)) throw Error('Missing structured check result: ' + prefix);
  return JSON.parse(line.slice(prefix.length));
}

async function start(reviewFile: string, reviewId: string, expectedSource: string, attemptPath: string) {
  if (process.platform !== 'darwin') throw Error('Start qualification on the Mac that builds the archive.');
  if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(expectedSource)) throw Error('Use the full reviewed source commit.');
  const review = outside(reviewFile);
  const source = await sourceEvidence(review, reviewId, expectedSource);
  const attempt = outside(attemptPath);
  mkdirSync(attempt, {mode: 0o700});
  const logs = join(attempt, 'build-logs');
  mkdirSync(logs, {mode: 0o700});
  const {work, env} = workspace();
  const {checkout, clean} = cleanCheckout(work, source.source, env);
  const run = runner(checkout, logs, env);
  const builder = checkSource(run, work, env, source.baseline.commit, source.source);
  clean();
  assert.deepStrictEqual(await sourceEvidence(review, reviewId, expectedSource), source, 'Source or remote evidence changed.');
  const output = run.check('pack', process.execPath, [inspection + '/build.ts']);
  const {tarball, record} = runJsonLine(output);
  const bytes = evidenceFile(record);
  const provenance = verifiedProvenance(bytes, source, builder);
  const archive = 'mad-openspec-' + source.version + '.tgz';
  assert.equal(basename(tarball), archive);
  const archiveData = archiveBytes(tarball, provenance);
  writeFileSync(join(attempt, archive), archiveData, {flag: 'wx', mode: 0o400});
  writeFileSync(join(attempt, 'provenance.json'), bytes, {flag: 'wx', mode: 0o400});
  const manifest: Attempt = {
    schemaVersion: 1, review, reviewId, source, archive, provenanceSha256: sha256(bytes),
    builder, buildResults: run.results,
  };
  writeEvidence(join(attempt, 'attempt.json'), manifest);
  return {
    state: 'built', attempt, attemptId: sha256(json(manifest)), source: source.source, archive, provenance,
    next: 'Run the installed checks on the Mac and Ubuntu with the same attempt ID.',
  };
}

function checkUbuntu(consumer: string, work: string, logs: string, env: NodeJS.ProcessEnv, run: ReturnType<typeof runner>) {
  const strace = run.read('strace', ['--version']).split('\n')[0];
  const project = join(work, 'unsupported');
  mkdirSync(project);
  const trace = join(logs, 'inspection-process.trace');
  const node = realpathSync(process.execPath);
  const entry = join(consumer, packagePath, releaseEntry);
  const result = spawnSync('strace', ['-f', '-qq', '-s', '4096', '-e', 'trace=%process', '-o', trace, '--',
    node, '--no-addons', '--no-global-search-paths', entry, 'inspect', '--root', project, '--json'], {
    cwd: consumer, env: {PATH: env.PATH, LANG: 'C', LC_ALL: 'C'}, encoding: 'utf8', timeout: 30_000,
  });
  const resultPath = join(logs, 'inspection-result.json');
  writeEvidence(resultPath, {exit: result.status, stdout: result.stdout, stderr: result.stderr});
  if (result.error) throw result.error;
  assert.equal(result.status, 1, 'Expected installed inspection refusal. See ' + resultPath);
  assert.equal(result.stderr, '');
  const report = JSON.parse(result.stdout);
  assert.equal(report.availability, 'unavailable');
  assert.deepStrictEqual(report.issues?.map((issue: {code: string}) => issue.code), ['UNSUPPORTED_PLATFORM']);
  assert.deepStrictEqual([report.epics, report.stories], [[], []]);

  const lines = evidenceFile(trace).toString().split('\n');
  const launches = lines.filter(line => /\bexecve(?:at)?\(/.test(line));
  assert.equal(launches.length, 1, 'Unexpected executable in the refusal trace. See ' + trace);
  assert.ok(launches[0].includes('execve(' + JSON.stringify(node) + ','), 'Missing initial Node launch.');
  for (const line of lines.filter(line => /\b(?:vfork|fork|clone3?)\(/.test(line))) {
    assert.match(line, /\bclone3?\(.*\bCLONE_THREAD\b/, 'Non-thread child creation in refusal trace: ' + line);
  }
  return {strace, traceSha256: fileHash(trace), refusalSha256: fileHash(resultPath)};
}

function platform(host: 'mac' | 'ubuntu', attempt: SavedAttempt) {
  const {source, provenance, directory: path, id, archivePath} = attempt;
  if (process.platform !== (host === 'mac' ? 'darwin' : 'linux'))
    throw Error('Run the ' + host + ' installed checks on the corresponding host.');
  if (git(['rev-parse', 'HEAD']).stdout.trim() !== source.source)
    throw Error('Platform checkout HEAD differs from the reviewed source.');
  archiveBytes(archivePath, provenance);
  if (hasEvidence(path, host + '.json')) throw Error('Platform results already exist for ' + host + '.');
  const logs = mkdtempSync(join(path, host + '-logs-'));
  const {work, env} = workspace();
  const {checkout, clean} = cleanCheckout(work, source.source, env);
  const run = runner(checkout, logs, env);
  const configuration = checkSource(run, work, env, source.baseline.commit, source.source);
  if (host === 'mac') {
    for (const key of ['arch', 'kernel', 'node'] as const) {
      assert.equal(configuration[key], provenance.reader[key], 'Installed Mac reader ' + key + ' pin');
    }
  }
  clean();
  const consumer = join(work, 'consumer');
  mkdirSync(consumer);
  const staged = join(work, attempt.archive);
  writeFileSync(staged, archiveBytes(archivePath, provenance), {flag: 'wx', mode: 0o400});
  run.check('install', 'npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix', consumer, staged]);
  run.check('installed-package', process.execPath, ['scripts/check-package.ts', consumer, provenance.reader.sha256]);

  const common = {schemaVersion: 1 as const, attempt: id, source: source.source, archiveSha256: provenance.sha256,
    configuration, checks: run.results, logs: basename(logs)};
  let result: PlatformEvidence;
  if (host === 'mac') {
    const baseline = join(work, 'baseline');
    mkdirSync(baseline);
    const previous = 'mad-openspec-' + source.baseline.version + '.tgz';
    const baselineTar = join(baseline, previous);
    run.check('baseline-pack', 'npm', ['pack', '--ignore-scripts', '--pack-destination', baseline,
      'mad-openspec@' + source.baseline.version]);
    assert.equal(sha512(evidenceFile(baselineTar)), source.remote.baselineIntegrity, 'Public baseline integrity');
    run.check('baseline-install', 'npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--prefix',
      baseline, baselineTar]);
    const baselineEntry = join(baseline, packagePath, releaseEntry);
    const output = run.check('inspection', process.execPath, [inspection + '/qualify.ts', archivePath,
      baselineEntry, provenance.sha256, provenance.integrity]);
    const metrics = runJsonLine(output, 'QUALIFICATION_METRICS ');
    const entry = join(metrics.consumer, packagePath, releaseEntry);
    const reader = join(metrics.consumer, packagePath, inspection, 'reader');
    verifyHash(reader, provenance.reader.sha256);
    result = {...common, host, metrics, installed: {entry, reader, entrySha256: fileHash(entry)}};
  } else {
    result = {...common, host, ...checkUbuntu(consumer, work, logs, env, run)};
  }
  const file = join(path, host + '.json');
  writeEvidence(file, result);
  return {state: 'passed', file, evidenceSha256: fileHash(file), ...result};
}

async function reconcile(attempt: SavedAttempt) {
  const {review, reviewId, source, provenance, archivePath} = attempt;
  assert.deepStrictEqual(await sourceEvidence(review, reviewId, source.source), source,
    'Reviewed source or relevant remote evidence changed.');
  archiveBytes(archivePath, provenance);
}

async function resume(attempt: SavedAttempt, expectedReport?: string) {
  await reconcile(attempt);
  return qualificationState(attempt, expectedReport);
}

export function qualificationState(attempt: SavedAttempt, expectedReport?: string) {
  const report = join(attempt.directory, 'qualification.md');
  const receiptPath = join(attempt.directory, 'local-candidate.json');
  if (hasEvidence(attempt.directory, 'local-candidate.json')) {
    const receipt = JSON.parse(evidenceFile(receiptPath).toString());
    assert.deepStrictEqual(receipt, candidateReceipt(attempt, receipt.reportSha256), 'Local candidate receipt changed.');
    if (expectedReport) assert.equal(receipt.reportSha256, expectedReport, 'Local candidate report digest changed.');
    expectedReport = receipt.reportSha256;
  }
  if (expectedReport !== undefined) verifyHash(report, expectedReport);
  const evidence = reviewEvidence(attempt);
  const common = {attempt: attempt.directory, attemptId: attempt.id, source: attempt.source.source};
  if (evidence.state === 'blocked') return {...common, ...evidence, provenance: attempt.provenance,
    builder: attempt.builder, sourceChecks: attempt.buildResults};
  if (!expectedReport && !hasEvidence(attempt.directory, 'confirmation.json'))
    return {...common, state: 'audit-ready' as const, auditSha256: evidence.audit.sha256,
    next: 'Review the complete Mac audit evidence and obtain explicit maintainer confirmation.'};
  const accepted: Confirmation = JSON.parse(evidenceFile(join(attempt.directory, 'confirmation.json')).toString());
  if (!expectedReport) {
    const digest = sha256(qualificationReport(attempt, evidence, accepted));
    if (hasEvidence(attempt.directory, 'qualification.md')) verifyHash(report, digest);
    return {...common, state: 'audit-confirmed' as const, auditSha256: accepted.auditSha256, maintainer: accepted.maintainer,
      next: 'Finish saving the local report with the recorded audit confirmation.'};
  }
  verifyQualificationReport(attempt, evidence, accepted, expectedReport);
  return {...common, state: 'qualified' as const, report, receipt: receiptPath, reportSha256: expectedReport,
    next: 'Consumer review is pending an explicit choice.'};
}

function candidateReceipt(attempt: SavedAttempt, reportSha256: string) {
  return {schemaVersion: 1, attemptId: attempt.id, source: attempt.source.source, archivePath: attempt.archive,
    report: 'qualification.md', reportSha256, pending: ['consumer review', 'candidate approval']};
}

async function confirm(attempt: SavedAttempt, auditSha256: string, maintainer: string) {
  await reconcile(attempt);
  const evidence = reviewEvidence(attempt);
  if (evidence.state !== 'audit-ready') return evidence;
  const accepted = confirmation(attempt, evidence, auditSha256, maintainer);
  const file = join(attempt.directory, 'confirmation.json');
  if (hasEvidence(attempt.directory, 'confirmation.json')) {
    const existing = JSON.parse(evidenceFile(file).toString()) as Confirmation;
    assert.deepStrictEqual(existing, {...accepted, confirmedAt: existing.confirmedAt}, 'Audit confirmation changed.');
    accepted.confirmedAt = existing.confirmedAt;
  } else {
    writeEvidence(file, accepted);
  }
  const path = join(attempt.directory, 'qualification.md');
  const report = qualificationReport(attempt, evidence, accepted);
  if (!hasEvidence(attempt.directory, 'qualification.md')) writeFileSync(path, report, {flag: 'wx', mode: 0o600});
  const digest = sha256(report);
  verifyHash(path, digest);
  if (!hasEvidence(attempt.directory, 'local-candidate.json'))
    writeEvidence(join(attempt.directory, 'local-candidate.json'), candidateReceipt(attempt, digest));
  return resume(attempt, digest);
}

async function main(args: string[]) {
  repository();
  const [command, first, second, third, fourth] = args;
  if (command === 'start' && args.length === 5) return start(first, second, third, fourth);
  if (command === 'platform' && ['mac', 'ubuntu'].includes(first) && args.length === 4)
    return platform(first as 'mac' | 'ubuntu', readAttempt(directory(second), third, first === 'mac'));
  if (command === 'resume' && (args.length === 3 || args.length === 4))
    return resume(readAttempt(directory(first), second), third);
  if (command === 'confirm' && args.length === 5)
    return confirm(readAttempt(directory(first), second), third, fourth);
  throw Error('Usage: release-qualification.ts start <review-file> <review-id> <source> <new-attempt-dir> | ' +
    'platform <mac|ubuntu> <attempt-dir> <attempt-id> | resume <attempt-dir> <attempt-id> [report-sha256] | ' +
    'confirm <attempt-dir> <attempt-id> <audit-sha256> <maintainer>');
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const result = await main(process.argv.slice(2));
    console.log(json(result).trimEnd());
    if (result.state === 'blocked') process.exitCode = 1;
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
