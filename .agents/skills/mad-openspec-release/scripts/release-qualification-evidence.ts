import {deepStrictEqual} from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {isAbsolute, join} from 'node:path';
import {sha256} from './release-preparation-edits.ts';
import {
  checkHost, evidenceFile, fileHash, hashPattern, integrityPattern, json, sha512, sourceChecks, verifyHash,
} from './release-qualification-source.ts';
import type {Configuration, Runner, SourceEvidence} from './release-qualification-source.ts';

type Results = Runner['results'];
export type Provenance = {
  source: string;
  version: string;
  inspectionPin: string;
  builtAt: string;
  integrity: string;
  sha256: string;
  lockfile: string;
  reader: {sha256: string; source: string; mode: string; signing: string; kernel: string; arch: string; node: string};
  npm: string;
  clang: string;
  macOS: string;
};
export type Attempt = {
  schemaVersion: 1;
  review: string;
  reviewId: string;
  source: SourceEvidence;
  archive: string;
  provenanceSha256: string;
  builder: Configuration;
  buildResults: Results;
};
type Metrics = {runs: number; maximumMs: number; limits: Record<string, number>; consumer: string};
type Installed = {entry: string; reader: string; entrySha256: string};
type PlatformCheck = {
  schemaVersion: 1;
  attempt: string;
  source: string;
  archiveSha256: string;
  configuration: Configuration;
  checks: Results;
  logs: string;
};
export type PlatformEvidence =
  | (PlatformCheck & {host: 'mac'; metrics: Metrics; installed: Installed})
  | (PlatformCheck & {host: 'ubuntu'; strace: string; traceSha256: string; refusalSha256: string});

export const macChecks = ['install', 'installed-package', 'baseline-pack', 'baseline-install', 'inspection'];
export const ubuntuChecks = ['install', 'installed-package'];

export function verifiedProvenance(
  bytes: Buffer, source: SourceEvidence, builder: Configuration,
): Provenance {
  const provenance = JSON.parse(bytes.toString()) as Provenance;
  const {reader} = provenance;
  if (provenance.source !== source.source || provenance.version !== source.version ||
      provenance.inspectionPin !== source.inspectionPin || provenance.lockfile !== source.lockfile ||
      reader?.source !== source.readerSource || !hashPattern.test(reader.sha256) ||
      reader.mode !== '0755' || reader.signing !== 'ad hoc' || reader.node !== builder.node ||
      reader.kernel !== builder.kernel || reader.arch !== builder.arch ||
      provenance.npm !== builder.npm || provenance.clang !== builder.compiler || provenance.macOS !== builder.os ||
      !hashPattern.test(provenance.sha256) || !integrityPattern.test(provenance.integrity) ||
      !Number.isFinite(Date.parse(provenance.builtAt)))
    throw Error('Builder provenance does not match the reviewed source and Mac configuration.');
  return provenance;
}

export function archiveBytes(file: string, provenance: Provenance) {
  const bytes = evidenceFile(file);
  if (sha256(bytes) !== provenance.sha256 || sha512(bytes) !== provenance.integrity)
    throw Error('Archive does not match the original SHA-256 and SHA-512 SRI: ' + file);
  return bytes;
}

export function verifyLogs(directory: string, results: Results, required: readonly string[]) {
  deepStrictEqual(Object.keys(results).sort(), [...required].sort(), 'Required command results');
  for (const [name, result] of Object.entries(results)) {
    if (result.log !== name + '.log') throw Error('Unexpected log name for ' + name);
    verifyHash(join(directory, result.log), result.sha256);
  }
}

export function readAttempt(directory: string, id: string, checkBuildLogs = true) {
  const attempt = JSON.parse(verifyHash(join(directory, 'attempt.json'), id).toString()) as Attempt;
  if (attempt.schemaVersion !== 1 || !hashPattern.test(attempt.reviewId) ||
      !/^mad-openspec-\d+\.\d+\.\d+\.tgz$/.test(attempt.archive) ||
      attempt.archive !== 'mad-openspec-' + attempt.source.version + '.tgz' || attempt.builder.platform !== 'darwin')
    throw Error('Invalid candidate attempt.');
  checkHost(attempt.builder);
  const provenance = verifiedProvenance(
    verifyHash(join(directory, 'provenance.json'), attempt.provenanceSha256), attempt.source, attempt.builder,
  );
  if (checkBuildLogs) verifyLogs(join(directory, 'build-logs'), attempt.buildResults, [...sourceChecks, 'pack']);
  return {...attempt, id, provenance, directory, archivePath: join(directory, attempt.archive)};
}

export type SavedAttempt = ReturnType<typeof readAttempt>;

function readPlatform(attempt: SavedAttempt, host: PlatformEvidence['host']) {
  const file = join(attempt.directory, host + '.json');
  const bytes = evidenceFile(file);
  const record = JSON.parse(bytes.toString()) as PlatformEvidence;
  if (record.schemaVersion !== 1 || record.host !== host || record.attempt !== attempt.id ||
      record.source !== attempt.source.source || record.archiveSha256 !== attempt.provenance.sha256)
    throw Error(host + ' evidence belongs to a different attempt, source or archive.');
  checkHost(record.configuration);
  if (!new RegExp('^' + host + '-logs-[a-zA-Z0-9]{6}$').test(record.logs))
    throw Error('Invalid platform logs path for ' + host + '.');
  const logs = join(attempt.directory, record.logs);
  if (record.host === 'mac') {
    if (record.configuration.platform !== 'darwin' || !Number.isInteger(record.metrics?.runs) ||
        record.metrics.runs <= 0 || !Number.isFinite(record.metrics.maximumMs) || record.metrics.maximumMs <= 0 ||
        Object.keys(record.metrics.limits ?? {}).length === 0 || !hashPattern.test(record.installed?.entrySha256) ||
        !isAbsolute(record.installed.entry) || !isAbsolute(record.installed.reader))
      throw Error('Missing installed Mac configurations, metrics or identity.');
    verifyLogs(logs, record.checks, [...sourceChecks, ...macChecks]);
  } else {
    if (record.configuration.platform !== 'linux' || !record.strace?.startsWith('strace '))
      throw Error('Missing Ubuntu configuration or process trace version.');
    verifyLogs(logs, record.checks, [...sourceChecks, ...ubuntuChecks]);
    verifyHash(join(logs, 'inspection-process.trace'), record.traceSha256);
    verifyHash(join(logs, 'inspection-result.json'), record.refusalSha256);
  }
  return {record, sha256: sha256(bytes)};
}

export const traceCases = ['cli-success', 'cli-refusal', 'reader-success', 'reader-refusal'] as const;
export const manualChecks = ['volume-crossing', 'cli-termination', 'reader-termination', 'deadline'] as const;
const auditFields = ['codeOrigins', 'processLaunches', 'writeAttempts', 'failedLookups', 'samplingLimits', 'orderedReplies'] as const;

type Attachment = {file: string; sha256: string};
type AuditEvidence = {
  schemaVersion: 1;
  attempt: string;
  source: string;
  archiveSha256: string;
  macRecordSha256: string;
  findings: Record<typeof auditFields[number], string>;
  traces: Record<typeof traceCases[number], Attachment & {executable: string; pid: number; observation: string}>;
  checks: Record<typeof manualChecks[number], Attachment & {outcome: 'passed'; observation: string}>;
};

function recorded(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function readAudit(attempt: SavedAttempt, mac: ReturnType<typeof readPlatform>) {
  const bytes = evidenceFile(join(attempt.directory, 'audit.json'));
  const audit = JSON.parse(bytes.toString()) as AuditEvidence;
  if (audit.schemaVersion !== 1 || audit.attempt !== attempt.id || audit.source !== attempt.source.source ||
      audit.archiveSha256 !== attempt.provenance.sha256 || audit.macRecordSha256 !== mac.sha256 ||
      mac.record.host !== 'mac')
    throw Error('Audit evidence belongs to another Mac installation or source.');
  const gaps: string[] = [];
  for (const field of auditFields) {
    if (!recorded(audit.findings?.[field])) gaps.push(field);
  }
  const verifiedTraces = new Set<string>();
  const attachment = (object: Attachment) => {
    if (typeof object.file !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(object.file))
      throw Error('Expected evidence file name within audit-evidence.');
    verifyHash(join(attempt.directory, 'audit-evidence', object.file), object.sha256);
  };
  for (const name of traceCases) {
    const trace = audit.traces?.[name];
    const executable = name.startsWith('cli-') ? mac.record.installed.entry : mac.record.installed.reader;
    if (!trace || trace.executable !== executable || !Number.isSafeInteger(trace.pid) || trace.pid <= 0 ||
        !recorded(trace.observation) || verifiedTraces.has(trace.sha256)) {
      gaps.push(name + ' attributable trace');
      continue;
    }
    try {
      attachment(trace);
      verifiedTraces.add(trace.sha256);
    } catch (error) {
      gaps.push(name + ' (' + (error as Error).message + ')');
    }
  }
  for (const name of manualChecks) {
    const check = audit.checks?.[name];
    if (check?.outcome !== 'passed' || !recorded(check.observation)) {
      gaps.push(name + ' passed observation');
      continue;
    }
    try {
      attachment(check);
    } catch (error) {
      gaps.push(name + ' (' + (error as Error).message + ')');
    }
  }
  if (gaps.length) throw Error('Incomplete Mac audit: ' + gaps.join(', '));
  return {audit, sha256: sha256(bytes)};
}

export function reviewEvidence(attempt: SavedAttempt) {
  const gated = <T>(name: string, read: () => T) => {
    try {
      return read();
    } catch (error) {
      gaps.push(name + ': ' + (error as Error).message);
    }
  };
  const gaps: string[] = [];
  const mac = gated('Mac installed checks', () => readPlatform(attempt, 'mac'));
  const ubuntu = gated('Ubuntu installed checks', () => readPlatform(attempt, 'ubuntu'));
  const audit = mac && gated('Mac audit', () => readAudit(attempt, mac));
  if (!mac || !ubuntu || !audit) return {state: 'blocked' as const, gaps, mac, ubuntu};
  return {state: 'audit-ready' as const, gaps, mac, ubuntu, audit};
}

type CompleteEvidence = Extract<ReturnType<typeof reviewEvidence>, {state: 'audit-ready'}>;
export type Confirmation = {
  schemaVersion: 1;
  attempt: string;
  auditSha256: string;
  macRecordSha256: string;
  ubuntuRecordSha256: string;
  maintainer: string;
  confirmedAt: string;
};

export function confirmation(attempt: SavedAttempt, evidence: CompleteEvidence, auditSha256: string, maintainer: string) {
  if (auditSha256 !== evidence.audit.sha256 || !recorded(maintainer) || /[\r\n]/.test(maintainer))
    throw Error('Confirm the exact current audit evidence digest and identify the maintainer.');
  return {
    schemaVersion: 1, attempt: attempt.id, auditSha256, macRecordSha256: evidence.mac.sha256,
    ubuntuRecordSha256: evidence.ubuntu.sha256, maintainer, confirmedAt: new Date().toISOString(),
  } satisfies Confirmation;
}

export function qualificationReport(attempt: SavedAttempt, evidence: CompleteEvidence, accepted: Confirmation) {
  const current = confirmation(attempt, evidence, accepted.auditSha256, accepted.maintainer);
  if (!Number.isFinite(Date.parse(accepted.confirmedAt))) throw Error('Missing maintainer audit confirmation time.');
  deepStrictEqual(accepted, {...current, confirmedAt: accepted.confirmedAt}, 'Saved audit confirmation changed.');
  const report = {
    attempt: attempt.id, reviewedDiff: attempt.reviewId, source: attempt.source,
    archive: attempt.archive, provenanceSha256: attempt.provenanceSha256, provenance: attempt.provenance,
    builder: attempt.builder, sourceChecks: attempt.buildResults, mac: evidence.mac, ubuntu: evidence.ubuntu,
    audit: evidence.audit, confirmation: accepted, gaps: [], pending: ['consumer review', 'candidate approval'],
  };
  return '# Qualification report\n\n' +
    'This local candidate is ready for consumer review. Candidate approval is pending.\n\n' +
    '~~~json\n' + json(report) + '~~~\n';
}

export function verifyQualificationReport(
  attempt: SavedAttempt, evidence: CompleteEvidence, accepted: Confirmation, expectedReport: string,
) {
  if (sha256(qualificationReport(attempt, evidence, accepted)) !== expectedReport)
    throw Error('Saved qualification report does not match the reviewed source or current evidence.');
}

export function hasEvidence(directory: string, name: string) {
  return existsSync(join(directory, name));
}
