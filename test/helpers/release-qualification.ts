import {mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import type {TestContext} from 'node:test';
import {sha256} from '../../.agents/skills/mad-openspec-release/scripts/release-preparation-edits.ts';
import {
  macChecks, readAttempt, traceCases, manualChecks, ubuntuChecks,
} from '../../.agents/skills/mad-openspec-release/scripts/release-qualification-evidence.ts';
import type {Attempt, PlatformEvidence, Provenance} from '../../.agents/skills/mad-openspec-release/scripts/release-qualification-evidence.ts';
import {
  fileHash, sha512, sourceChecks, writeEvidence,
} from '../../.agents/skills/mad-openspec-release/scripts/release-qualification-source.ts';

const digest = 'a'.repeat(64);
export const syntheticArchive = Buffer.from('Synthetic archive bytes shared across source fixtures.');

function fixtureSource(sourceId: string): Attempt['source'] {
  return {
    source: sourceId, base: 'c'.repeat(40), branch: 'refs/heads/main', version: '0.8.2',
    inspectionPin: '0.8.2', baseline: {version: '0.8.1', tag: 'v0.8.1', commit: 'd'.repeat(40), object: 'e'.repeat(40)},
    lockfile: digest, readerSource: digest,
    remote: {origin: digest, registry: digest, sourceRef: null, baselineIntegrity: sha512(syntheticArchive)},
  };
}

export function qualificationFixture(t: TestContext, sourceId = 'a'.repeat(40),
  source = fixtureSource(sourceId), review = {file: 'review.json', id: digest}) {
  const directory = mkdtempSync(join(realpathSync(tmpdir()), 'qualification-fixture-'));
  t.after(() => rmSync(directory, {recursive: true, force: true}));
  const archive = 'mad-openspec-' + source.version + '.tgz';
  writeFileSync(join(directory, archive), syntheticArchive);
  const configuration = {
    platform: 'darwin' as const, filesystem: 'apfs', os: 'Synthetic Mac', kernel: '1.0.0', arch: 'arm64',
    hostname: 'fixture', systemVersion: '1', node: 'v22.20.0', npm: '10.9.3', clang: 'fixture clang',
    compiler: 'fixture clang', git: 'git fixture', uv: 'uv fixture', python: '3.12.13', pyyaml: '6.0.5',
  };
  const provenance: Provenance = {
    source: sourceId, version: source.version, inspectionPin: source.inspectionPin, builtAt: '2026-01-01T00:00:00.000Z',
    sha256: sha256(syntheticArchive), integrity: sha512(syntheticArchive), lockfile: source.lockfile,
    reader: {sha256: digest, source: source.readerSource, signing: 'ad hoc', mode: '0755', kernel: '1.0.0',
      arch: 'arm64', node: 'v22.20.0'},
    npm: configuration.npm, macOS: configuration.os, clang: configuration.clang,
  };
  writeEvidence(join(directory, 'provenance.json'), provenance);

  function logs(name: string, names: readonly string[]) {
    const folder = join(directory, name);
    mkdirSync(folder);
    return Object.fromEntries(names.map(check => {
      const log = check + '.log';
      const file = join(folder, log);
      writeFileSync(file, 'Simulated log for ' + check);
      return [check, {log, sha256: fileHash(file)}];
    }));
  }

  const manifest: Attempt = {
    schemaVersion: 1, review: review.file, reviewId: review.id, archive, builder: configuration,
    source,
    provenanceSha256: fileHash(join(directory, 'provenance.json')),
    buildResults: logs('build-logs', [...sourceChecks, 'pack']),
  };
  writeEvidence(join(directory, 'attempt.json'), manifest);
  const attempt = readAttempt(directory, fileHash(join(directory, 'attempt.json')));
  const common = {schemaVersion: 1 as const, attempt: attempt.id, source: sourceId, archiveSha256: provenance.sha256};
  const installed = {entry: '/fixture/installed/cli', reader: '/fixture/installed/reader', entrySha256: digest};
  const mac: PlatformEvidence = {
    ...common, host: 'mac', configuration, installed, logs: 'mac-logs-abc123',
    metrics: {runs: 1, maximumMs: 42, limits: {milliseconds: 5000}, consumer: '/fixture'},
    checks: logs('mac-logs-abc123', [...sourceChecks, ...macChecks]),
  };
  const ubuntuLogs = 'ubuntu-logs-abc123';
  const ubuntuChecksRan = logs(ubuntuLogs, [...sourceChecks, ...ubuntuChecks]);
  const refusal = join(directory, ubuntuLogs, 'inspection-result.json');
  const trace = join(directory, ubuntuLogs, 'inspection-process.trace');
  writeFileSync(refusal, 'Synthetic refusal');
  writeFileSync(trace, 'Synthetic process trace');
  const ubuntu: PlatformEvidence = {
    ...common, host: 'ubuntu', configuration: {...configuration, platform: 'linux', os: 'ID=ubuntu'},
    logs: ubuntuLogs, checks: ubuntuChecksRan, strace: 'strace fixture',
    traceSha256: fileHash(trace), refusalSha256: fileHash(refusal),
  };
  const macFile = join(directory, 'mac.json');
  writeEvidence(macFile, mac);
  writeEvidence(join(directory, 'ubuntu.json'), ubuntu);

  const auditDirectory = join(directory, 'audit-evidence');
  mkdirSync(auditDirectory);
  function attachment(name: string) {
    const file = join(auditDirectory, name);
    writeFileSync(file, 'Synthetic ' + name);
    return {file: name, sha256: fileHash(file), observation: 'Synthetic observation for evidence gate tests.'};
  }
  const audit = {
    ...common, macRecordSha256: fileHash(macFile),
    traces: Object.fromEntries(traceCases.map((name, position) => [name, {
      ...attachment(name), executable: name.startsWith('cli-') ? installed.entry : installed.reader, pid: position + 1,
    }])),
    checks: Object.fromEntries(manualChecks.map(name => [name, {...attachment(name), outcome: 'passed'}])),
    findings: Object.fromEntries(['codeOrigins', 'processLaunches', 'writeAttempts', 'failedLookups',
      'samplingLimits', 'orderedReplies'].map(name => [name, 'Synthetic finding for ' + name])),
  };
  return {attempt, audit, provenance};
}
