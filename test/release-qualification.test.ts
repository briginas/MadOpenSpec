import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {sha256} from '../.agents/skills/mad-openspec-release/scripts/release-preparation-edits.ts';
import {
  archiveBytes, confirmation, qualificationReport, readAttempt, reviewEvidence, verifyQualificationReport,
} from '../.agents/skills/mad-openspec-release/scripts/release-qualification-evidence.ts';
import {json, verifyHash, writeEvidence} from '../.agents/skills/mad-openspec-release/scripts/release-qualification-source.ts';
import {
  approvalRecord, assemble, candidateKey, readCandidate,
} from '../.agents/skills/mad-openspec-release/scripts/release-approval-records.ts';
import {qualificationFixture as fixture, syntheticArchive} from './helpers/release-qualification.ts';

test('passing platform evidence and partial audit cannot qualify the candidate', t => {
  const {attempt, audit} = fixture(t);
  const file = join(attempt.directory, 'audit.json');
  let state = reviewEvidence(attempt);
  assert.equal(state.state, 'blocked');
  assert.match(state.gaps.join('\n'), /audit\.json/);
  const partial = structuredClone(audit);
  delete partial.traces['reader-refusal'];
  writeEvidence(file, partial);
  state = reviewEvidence(attempt);
  assert.equal(state.state, 'blocked');
  assert.match(state.gaps.join('\n'), /reader-refusal attributable trace/);
  writeFileSync(file, json(audit));
  state = reviewEvidence(attempt);
  assert.equal(state.state, 'audit-ready');
  assert.throws(() => confirmation(attempt, state, 'unreviewed', 'Test maintainer'), /exact current audit/);
  writeFileSync(join(attempt.directory, 'audit-evidence', 'reader-refusal'), 'Changed after collection');
  assert.match(reviewEvidence(attempt).gaps.join('\n'), /reader-refusal.*digest mismatch/);
});

test('reject changed archive, provenance and report from another source with the same archive', t => {
  const left = fixture(t);
  const right = fixture(t, 'b'.repeat(40));
  assert.equal(left.provenance.sha256, right.provenance.sha256);
  for (const {attempt, audit} of [left, right]) writeEvidence(join(attempt.directory, 'audit.json'), audit);
  const first = reviewEvidence(left.attempt);
  const second = reviewEvidence(right.attempt);
  assert.equal(first.state, 'audit-ready');
  assert.equal(second.state, 'audit-ready');
  const accepted = confirmation(left.attempt, first, first.audit.sha256, 'Test maintainer');
  const alternate = confirmation(right.attempt, second, second.audit.sha256, 'Test maintainer');
  const expected = qualificationReport(left.attempt, first, accepted);
  const substitute = qualificationReport(right.attempt, second, alternate);
  verifyQualificationReport(left.attempt, first, accepted, sha256(expected));
  assert.throws(() => verifyQualificationReport(left.attempt, first, accepted, sha256(substitute)), /current evidence/);
  const report = join(left.attempt.directory, 'qualification.md');
  writeFileSync(report, substitute);
  assert.throws(() => verifyHash(report, sha256(expected)), /digest mismatch/);

  assert.deepEqual(archiveBytes(left.attempt.archivePath, left.provenance), syntheticArchive);
  writeFileSync(left.attempt.archivePath, Buffer.concat([syntheticArchive, Buffer.from('substitution')]));
  assert.throws(() => archiveBytes(left.attempt.archivePath, left.provenance), /original SHA-256 and SHA-512 SRI/);

  const provenancePath = join(left.attempt.directory, 'provenance.json');
  writeFileSync(provenancePath, readFileSync(join(right.attempt.directory, 'provenance.json')));
  assert.throws(() => readAttempt(left.attempt.directory, left.attempt.id), /provenance.json/);
});

test('the isolated candidate binds its four blobs to the qualified report and confirmed consumer review', t => {
  const {attempt, audit} = fixture(t);
  writeEvidence(join(attempt.directory, 'audit.json'), audit);
  const evidence = reviewEvidence(attempt);
  assert.equal(evidence.state, 'audit-ready');
  const accepted = confirmation(attempt, evidence, evidence.audit.sha256, 'Synthetic Auditor');
  const report = qualificationReport(attempt, evidence, accepted);
  const reportFile = join(attempt.directory, 'qualification.md');
  writeFileSync(reportFile, report);
  const review = {candidate: candidateKey(attempt, sha256(report)), reviewer: 'Synthetic Consumer',
    reviewedAt: '2026-01-02T00:00:00.000Z'};
  assert.throws(() => approvalRecord(attempt, review, 'Synthetic Maintainer', attempt.provenance.builtAt),
    /review or approval chronology/);
  const approval = approvalRecord(attempt, review, 'Synthetic Maintainer', '2026-01-03T00:00:00.000Z');
  assert.equal(readCandidate(attempt, review), undefined);
  assemble(attempt, approval);
  const saved = readCandidate(attempt, review)!;
  assert.equal(saved.approval.qualificationSha256, sha256(report));
  assert.deepEqual(saved.approval, approval);
  assert.throws(() => readCandidate(attempt, undefined), /no confirmed consumer review/);
  assert.throws(() => readCandidate(attempt, {...review, reviewer: 'Another Consumer'}),
    /Approval does not match/);
  writeFileSync(reportFile, report + '\nChanged observations.');
  assert.throws(() => readCandidate(attempt, review), /Evidence digest mismatch/);
  writeFileSync(reportFile, report);
  writeFileSync(saved.approvalPath, json({...approval, maintainer: 'Another Maintainer'}));
  assert.throws(() => readCandidate(attempt, review), /Evidence digest mismatch/);
});
