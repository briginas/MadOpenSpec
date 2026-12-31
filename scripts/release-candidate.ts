import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {appendFileSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {
  archiveIntegrity, publishedArchive, publicRegistry, releaseNotes, verifyRegistryIntegrity,
} from './release-evidence.ts';
export {archiveIntegrity, verifyRegistryIntegrity} from './release-evidence.ts';

const objectId = /^[a-f0-9]{40}$/;
const sha256 = /^[a-f0-9]{64}$/;
const sri = /^sha512-[A-Za-z0-9+/]{86}==$/;
const stableVersion = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

export function verifyArchive(bytes: Buffer, integrity: string) {
  assert.match(integrity, sri, 'Missing or invalid approved SHA-512');
  assert.equal(archiveIntegrity(bytes), integrity, 'Archive differs from the approved SHA-512');
}

export function candidate(cwd: string, version: string, tag: string) {
  const git = (...args: string[]) => execFileSync('git', args, {
    cwd, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const readGit = (...args: string[]) => git(...args).toString('utf8').trim();
  assert.match(version, stableVersion, 'Expected a stable package version');
  assert.equal(tag, 'v' + version, 'Tag differs from the package version');
  const tagRef = `refs/tags/${tag}`;
  const tagObject = readGit('rev-parse', '--verify', tagRef + '^{tag}');
  const source = readGit('rev-parse', 'HEAD');
  const [headers, message] = readGit('cat-file', 'tag', tagObject).split('\n\n', 2);
  assert.ok(headers.startsWith(`object ${source}\ntype commit\ntag ${tag}\n`), 'Tag does not identify this source commit');
  const [, artifact, integrity] = /^Candidate-Commit: ([a-f0-9]{40})\nArchive-Integrity: (sha512-[A-Za-z0-9+/]{86}==)(?:\n|$)/.exec(message ?? '') ?? [];
  assert.ok(artifact && integrity, 'Tag is missing the approved candidate commit and SHA-512');
  const branch = `refs/remotes/origin/release-candidates/${tag}`;
  assert.equal(readGit('rev-parse', '--verify', branch), artifact, 'Candidate branch differs from the approved commit');
  assert.equal(readGit('cat-file', '-t', artifact), 'commit');
  const blob = (file: string) => git('cat-file', 'blob', `${artifact}:${file}`);
  const approval = JSON.parse(blob('approval.json').toString('utf8'));
  const provenance = JSON.parse(blob('provenance.json').toString('utf8'));
  const qualification = blob('qualification.md');
  for (const [label, record] of [['Approval', approval], ['Provenance', provenance]] as const) {
    assert.equal(record.version, version, label + ' version mismatch');
    assert.equal(record.source, source, label + ' source mismatch');
    assert.equal(record.integrity, integrity, label + ' archive mismatch');
  }
  assert.match(provenance.source, objectId);
  assert.match(provenance.reader?.sha256 ?? '', sha256);
  assert.match(provenance.lockfile ?? '', sha256);
  assert.equal(provenance.lockfile, createHash('sha256').update(git('cat-file', 'blob', `${source}:package-lock.json`)).digest('hex'));
  assert.match(provenance.reader?.source ?? '', sha256);
  assert.equal(provenance.reader.source, createHash('sha256').update(git('cat-file', 'blob', `${source}:scripts/inspection/reader.c`)).digest('hex'));
  assert.equal(provenance.reader?.mode, '0755');
  assert.equal(provenance.reader?.signing, 'ad hoc');
  assert.equal(approval.readerSha256, provenance.reader.sha256);
  assert.equal(approval.projectPin, version);
  assert.equal(approval.consumerReviewed, true, 'Missing consumer review');
  assert.equal(approval.macQualified, true, 'Missing Mac qualification');
  assert.equal(approval.ubuntuRefusalVerified, true, 'Missing Ubuntu qualification');
  assert.ok(typeof approval.maintainer === 'string' && approval.maintainer.trim(), 'Missing maintainer approval');
  const approvedAt = Date.parse(approval.approvedAt);
  const builtAt = Date.parse(provenance.builtAt);
  const taggedAt = /^tagger .+ (\d+) [+-]\d{4}$/m.exec(headers)?.[1];
  assert.ok(
    Number.isFinite(builtAt) && approvedAt >= builtAt && Math.floor(approvedAt / 1000) <= Number(taggedAt),
    'Approval must follow the build and precede the tag',
  );
  assert.equal(approval.qualificationSha256, createHash('sha256').update(qualification).digest('hex'), 'Approval does not identify the qualification record');
  assert.ok(qualification.length, 'Empty qualification record');
  const filename = `mad-openspec-${version}.tgz`;
  const bytes = blob(filename);
  verifyArchive(bytes, integrity);
  assert.equal(provenance.sha256, createHash('sha256').update(bytes).digest('hex'), 'Provenance archive SHA-256 mismatch');
  return {filename, bytes, integrity, tagObject, artifact, readerSha256: provenance.reader.sha256, qualification,
    reportSha256: approval.qualificationSha256 as string};
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'extract') {
    const [tag, output] = args;
    const {version} = JSON.parse(readFileSync('package.json', 'utf8'));
    const checked = candidate(process.cwd(), version, tag);
    writeFileSync(join(output, checked.filename), checked.bytes, {flag: 'wx'});
    writeFileSync(join(output, 'qualification.md'), checked.qualification, {flag: 'wx'});
    appendFileSync(process.env.GITHUB_OUTPUT!, [
      `version=${version}`,
      `integrity=${checked.integrity}`,
      `tag-object=${checked.tagObject}`,
      `candidate-commit=${checked.artifact}`,
      `report-sha256=${checked.reportSha256}`,
      `reader-sha256=${checked.readerSha256}`,
      '',
    ].join('\n'));
    return;
  }

  if (command === 'verify') {
    const [file, integrity] = args;
    verifyArchive(readFileSync(file), integrity);
    return;
  }

  if (command === 'registry') {
    const [version, expected] = args;
    assert.match(version, stableVersion);
    assert.match(expected, sri);
    const response = await fetch(`https://registry.npmjs.org/mad-openspec/${version}`, {
      headers: {'cache-control': 'no-cache'},
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) {
      process.exitCode = 3;
      return;
    }
    assert.ok(response.ok, 'npm registry returned HTTP ' + response.status);
    verifyRegistryIntegrity((await response.json()).dist?.integrity, expected);
    return;
  }
  if (command === 'notes') {
    const [version, output] = args;
    writeFileSync(output, releaseNotes(readFileSync('CHANGELOG.md', 'utf8'), version) + '\n', {flag: 'wx'});
    return;
  }
  if (command === 'registry-archive') {
    const [version, expected, archive] = args;
    const bytes = readFileSync(archive);
    verifyArchive(bytes, expected);
    if (!await publishedArchive(publicRegistry, version, bytes)) process.exitCode = 3;
    return;
  }
  throw Error('Expected extract, verify, registry, notes or registry-archive.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
