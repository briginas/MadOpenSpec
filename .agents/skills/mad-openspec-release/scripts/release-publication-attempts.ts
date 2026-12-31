import assert from 'node:assert/strict';
import {readRecord, record, timestamp} from './release-approval-records.ts';
import {sha256} from './release-preparation-edits.ts';
import {hashPattern, json} from './release-qualification-source.ts';

export const digest = (value: unknown) => sha256(json(value));
type Trigger = 'push-tag' | 'dispatch';
type Target = {ref: string; object: string; effects?: string[]};
type Slot = {key: string; number: number; previous: string | null};
type Authorization = {attemptId: string; evidence: string; effectsId: string; triggerId: string};
type Intent<T> = {operation: T; createdAt: string; authorization?: Authorization};
type RefusalEvidence = {kind: 'git-refused'; ref: string; object: string} |
  {kind: 'dispatch-validation'; status: 422};
type Refusal = {attemptId: string; recordedAt: string; evidence: RefusalEvidence};
type SavedAttempt<T> = {key: string; intent: Intent<T>; attemptId: string};

function effectsOf(operation: Target) {
  return operation.effects ?? ['publish to npm', 'create the GitHub Release'];
}

function authorize(action: Trigger, operation: Target, slot: Slot, evidence: string): Authorization {
  const attempt = {action, operation, slot, evidence, effects: effectsOf(operation)};
  return {attemptId: digest(attempt), evidence,
    effectsId: digest({decision: 'authorize-effects', attempt}),
    triggerId: digest({decision: 'authorize-trigger', attempt})};
}

export function triggerOffer<A extends Trigger, T extends Target>(
  action: A, operation: T, slot: Slot, evidence: unknown, priorRefusal?: Refusal,
) {
  return {next: action, operation, effects: effectsOf(operation), ...authorize(action, operation, slot, digest(evidence)),
    priorRefusal};
}

export function claimAttempt<T extends Target>(
  directory: string, slot: Slot, operation: T, authorization: Authorization,
) {
  const {attemptId, evidence, effectsId, triggerId} = authorization;
  const intent: Intent<T> = {operation, authorization: {attemptId, evidence, effectsId, triggerId},
    createdAt: new Date().toISOString()};
  // An installed intent is an exclusive claim. A concurrent claimant must
  // fail even if it presented the very same authorization.
  record(directory, slot.key, intent);
  return intent;
}

export function recordRefusal(directory: string, key: string, attemptId: string, evidence: RefusalEvidence) {
  const refusal: Refusal = {attemptId, recordedAt: new Date().toISOString(), evidence};
  record(directory, key + '-refused', refusal);
}

export function attemptHistory<T extends Target>(
  directory: string, base: string, action: Trigger, verifyOperation: (operation: T) => void,
) {
  const refused: (SavedAttempt<T> & {refusal: Refusal})[] = [];
  let prior: Refusal | undefined;
  for (let number = 1; ; number++) {
    const key = number === 1 ? base : base + '-try-' + number;
    const slot = {key, number, previous: prior ? digest(prior) : null};
    const intent = readRecord<Intent<T>>(directory, key);
    const refusal = readRecord<Refusal>(directory, key + '-refused');
    if (!intent) {
      assert.ok(!refusal && !readRecord(directory, key + '-accepted') && !readRecord(directory, key + '-run'),
        'Publication outcome has no recorded intent.');
      return {slot, prior, refused, current: undefined};
    }

    timestamp(intent.createdAt, prior?.recordedAt ?? intent.createdAt);
    verifyOperation(intent.operation);
    const authorization = intent.authorization;
    assert.ok(authorization || (authorization === undefined && number === 1), 'Missing authorization of a later attempt.');
    if (authorization) {
      assert.match(authorization.evidence, hashPattern, 'Invalid saved trigger evidence.');
      assert.deepStrictEqual(authorization, authorize(action, intent.operation, slot, authorization.evidence),
        'Saved trigger decisions do not identify this attempt.');
    }
    // The original dispatch used the operation digest in the run title.
    const attemptId = authorization?.attemptId ?? digest(intent.operation);
    const current = {key, intent, attemptId};
    if (!refusal) return {slot, prior, refused, current};

    assert.ok(authorization && refusal.attemptId === attemptId, 'Refusal does not identify the authorized attempt.');
    timestamp(refusal.recordedAt, intent.createdAt);
    assert.deepStrictEqual(refusal.evidence, action === 'push-tag' ?
      {kind: 'git-refused', ref: intent.operation.ref, object: intent.operation.object} :
      {kind: 'dispatch-validation', status: 422}, 'Refusal evidence differs from the attempted trigger.');
    assert.ok(!readRecord(directory, key + '-accepted') && !readRecord(directory, key + '-run'),
      'Refusal conflicts with a recorded Actions run.');
    refused.push({...current, refusal});
    prior = refusal;
  }
}
