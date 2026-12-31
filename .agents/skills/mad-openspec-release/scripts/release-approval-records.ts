import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {lstatSync, mkdtempSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sha256} from './release-preparation-edits.ts';
import {archiveBytes} from './release-qualification-evidence.ts';
import type {SavedAttempt} from './release-qualification-evidence.ts';
import {evidenceFile, json, verifyHash, writeEvidence} from './release-qualification-source.ts';

export const objectId = /^[a-f0-9]{40}$/;
const artifactRef = 'refs/heads/candidate';
const candidateIdentity = 'MadOpenSpec Release <release@mad-openspec.invalid>';

export function readRecord<T>(directory: string, name: string): T | undefined {
  const path = join(directory, name);
  if (!lstatSync(path, {throwIfNoEntry: false})) return;
  const saved = JSON.parse(evidenceFile(join(path, 'record.json')).toString());
  assert.ok(saved && typeof saved === 'object' && !Array.isArray(saved), 'Invalid handoff record: ' + name);
  return saved as T;
}

function installRecord(directory: string, name: string, prepare: (staging: string) => void) {
  const staging = mkdtempSync(join(directory, '.handoff-'));
  try {
    prepare(staging);
    // Each installed record directory is nonempty. Rename cannot replace one.
    renameSync(staging, join(directory, name));
  } finally {
    rmSync(staging, {recursive: true, force: true});
  }
}

export function record(directory: string, name: string, value: unknown) {
  installRecord(directory, name, staging => writeEvidence(join(staging, 'record.json'), value));
}

export function identity(value: string) {
  assert.ok(typeof value === 'string' && value.trim() === value && value.length > 0 &&
    !/[\x00-\x1f\x7f]/.test(value), 'Supply the recorded reviewer or maintainer identity.');
  return value;
}

export function timestamp(value: string, since: string) {
  const time = Date.parse(value);
  assert.ok(Number.isFinite(time) && new Date(time).toISOString() === value &&
    time >= Date.parse(since), 'Invalid review or approval chronology.');
  return value;
}

export function candidateKey(attempt: SavedAttempt, reportSha256: string) {
  const {provenance} = attempt;
  return {attemptId: attempt.id, version: provenance.version, source: provenance.source,
    integrity: provenance.integrity, archiveSha256: provenance.sha256,
    provenanceSha256: attempt.provenanceSha256, reportSha256};
}

type Key = ReturnType<typeof candidateKey>;
export type ConsumerReview = {candidate: Key; reviewer: string; reviewedAt: string};
export type Approval = ReturnType<typeof approvalRecord>;

export function approvalRecord(attempt: SavedAttempt, review: ConsumerReview, maintainer: string, time: string) {
  const {provenance} = attempt;
  return {
    version: provenance.version, source: provenance.source, integrity: provenance.integrity,
    readerSha256: provenance.reader.sha256, projectPin: provenance.inspectionPin,
    qualificationSha256: review.candidate.reportSha256, consumerReviewed: true,
    macQualified: true, ubuntuRefusalVerified: true, maintainer: identity(maintainer),
    approvedAt: timestamp(time, review.reviewedAt), consumerReviewSha256: sha256(json(review)),
  };
}

function candidateGitBytes(path: string, args: string[], input?: string | Buffer) {
  // The artifact repository inherits neither checkout configuration nor hooks.
  return execFileSync('git', ['--no-replace-objects', ...args], {
    cwd: path, input, stdio: ['pipe', 'pipe', 'pipe'], timeout: 30_000, maxBuffer: 16 * 1024 * 1024,
    env: {PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null'},
  });
}

function candidateGit(path: string, args: string[], input?: string | Buffer) {
  return candidateGitBytes(path, args, input).toString().trimEnd();
}

function candidateFiles(attempt: SavedAttempt, approval: Buffer, reportSha256: string) {
  return [
    ['approval.json', approval],
    [attempt.archive, archiveBytes(attempt.archivePath, attempt.provenance)],
    ['provenance.json', verifyHash(join(attempt.directory, 'provenance.json'), attempt.provenanceSha256)],
    ['qualification.md', verifyHash(join(attempt.directory, 'qualification.md'), reportSha256)],
  ] as const;
}

function artifactTree(repo: string, files: ReturnType<typeof candidateFiles>, write: boolean) {
  return files.map(([name, bytes]) => {
    const blob = candidateGit(repo, ['hash-object', ...(write ? ['-w'] : []), '--stdin'], bytes);
    return '100644 blob ' + blob + '\t' + name;
  }).join('\n');
}

function commitContents(tree: string, approvedAt: string) {
  const stamp = Math.floor(Date.parse(approvedAt) / 1000);
  return `tree ${tree}\nauthor ${candidateIdentity} ${stamp} +0000\ncommitter ${candidateIdentity} ${stamp} +0000\n\nApproved MadOpenSpec candidate\n`;
}

export function assemble(attempt: SavedAttempt, approval: Approval) {
  const bytes = Buffer.from(json(approval));
  const files = candidateFiles(attempt, bytes, approval.qualificationSha256);
  installRecord(attempt.directory, 'approved', staging => {
    const repo = join(staging, 'candidate.git');
    candidateGit(staging, ['init', '--bare', '--object-format=sha1', '--template=', repo]);
    const tree = candidateGit(repo, ['mktree'], artifactTree(repo, files, true) + '\n');
    const commit = candidateGit(repo, ['hash-object', '-t', 'commit', '-w', '--stdin'],
      commitContents(tree, approval.approvedAt));
    candidateGit(repo, ['update-ref', '--no-deref', artifactRef, commit, '0'.repeat(40)]);
    writeFileSync(join(staging, 'approval.json'), bytes, {flag: 'wx', mode: 0o600});
    writeEvidence(join(staging, 'record.json'), {commit, approvalSha256: sha256(bytes)});
  });
}

export function readCandidate(attempt: SavedAttempt, review: ConsumerReview | undefined) {
  const saved = readRecord<{commit: string; approvalSha256: string}>(attempt.directory, 'approved');
  if (!saved) return;
  assert.ok(review, 'Candidate approval has no confirmed consumer review.');
  assert.match(saved.commit, objectId, 'Invalid candidate commit.');
  const location = join(attempt.directory, 'approved');
  const approvalPath = join(location, 'approval.json');
  const bytes = verifyHash(approvalPath, saved.approvalSha256);
  const approval = JSON.parse(bytes.toString()) as Approval;
  assert.deepStrictEqual(approval, approvalRecord(attempt, review, approval.maintainer, approval.approvedAt),
    'Approval does not match the confirmed review and qualified candidate.');
  const repo = join(location, 'candidate.git');
  assert.equal(realpathSync(repo), repo, 'Unsafe candidate repository path.');
  assert.equal(candidateGit(repo, ['rev-parse', '--absolute-git-dir']), repo, 'Unexpected candidate repository.');
  assert.ok(!lstatSync(join(repo, 'objects/info/alternates'), {throwIfNoEntry: false}),
    'Candidate repository has alternate objects.');
  assert.equal(candidateGit(repo, ['rev-parse', '--verify', artifactRef]), saved.commit, 'Candidate ref changed.');
  const tree = candidateGit(repo, ['rev-parse', saved.commit + '^{tree}']);
  const files = candidateFiles(attempt, bytes, review.candidate.reportSha256);
  const expected = artifactTree(repo, files, false);
  assert.equal(candidateGit(repo, ['ls-tree', tree]), expected, 'Candidate tree differs from the four approved files.');
  for (const [file, contents] of files)
    assert.ok(candidateGitBytes(repo, ['cat-file', 'blob', saved.commit + ':' + file]).equals(contents),
      'Candidate blob differs from the approved file: ' + file);
  assert.equal(candidateGit(repo, ['cat-file', 'commit', saved.commit]) + '\n',
    commitContents(tree, approval.approvedAt), 'Candidate commit metadata or parent changed.');
  return {...saved, approval, approvalPath, repo};
}
