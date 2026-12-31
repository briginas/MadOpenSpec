import assert from 'node:assert/strict';
import {realpathSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha256} from './release-preparation-edits.ts';
import {git, repository} from './release-preparation-git.ts';
import {archiveBytes, hasEvidence, readAttempt} from './release-qualification-evidence.ts';
import type {SavedAttempt} from './release-qualification-evidence.ts';
import {qualificationState} from './release-qualification.ts';
import {hashPattern, json, outside, releaseSource} from './release-qualification-source.ts';
import {
  approvalRecord, assemble, candidateKey, identity, objectId, readCandidate, readRecord, record, timestamp,
} from './release-approval-records.ts';
import type {ConsumerReview} from './release-approval-records.ts';

const digest = (value: unknown) => sha256(json(value));
const now = () => new Date().toISOString();
type PushStep = 'push-source' | 'push-candidate';

function pushPlan(action: PushStep, url: string, ref: string, commit: string, previous: string | null, approval: string) {
  return {action, remote: 'origin', url, ref, commit, previous, approval};
}

type PushPlan = ReturnType<typeof pushPlan>;

function pushState(directory: string, plan: PushPlan, actual: string | null) {
  const operation = readRecord<PushPlan>(directory, plan.action);
  const completed = readRecord<{operation: string}>(directory, plan.action + '-verified');
  if (operation) assert.deepStrictEqual(operation, plan, 'Saved push permission no longer matches ' + plan.ref);
  if (completed) {
    assert.ok(operation, 'Completed push has no recorded operation.');
    assert.deepStrictEqual(completed, {operation: digest(plan)}, 'Conflicting push verification record.');
    assert.equal(actual, plan.commit, 'Previously verified remote ref changed: ' + plan.ref);
  }
  if (actual === plan.commit) {
    assert.ok(plan.previous === plan.commit || operation, 'Unexpected remote ref: ' + plan.ref);
    return true;
  }
  assert.equal(actual, plan.previous, 'Conflicting remote ref: ' + plan.ref);
  return false;
}

function readPhysicalRef(ref: string) {
  assert.equal(git(['symbolic-ref', '-q', ref], undefined, {allowed: [0, 1]}).status, 1,
    'Unexpected symbolic ref: ' + ref);
  const value = git(['for-each-ref', '--format=%(refname)%09%(objectname)', ref]).stdout.split('\n')
    .map(line => line.split('\t')).find(([name]) => name === ref);
  if (!value) return;
  assert.match(value[1], objectId);
  return value[1];
}

function tagPlan(attempt: SavedAttempt, candidate: NonNullable<ReturnType<typeof readCandidate>>) {
  return {
    action: 'create-tag' as const,
    ref: 'refs/tags/v' + attempt.source.version,
    source: attempt.source.source,
    candidate: candidate.commit,
    integrity: attempt.provenance.integrity,
    approval: candidate.approvalSha256,
  };
}

type TagPlan = ReturnType<typeof tagPlan>;
type TagIntent = {plan: TagPlan; object: string};

function tagMessage(plan: TagPlan) {
  return `Candidate-Commit: ${plan.candidate}\nArchive-Integrity: ${plan.integrity}\n`;
}

function tagHeader(plan: TagPlan) {
  return `object ${plan.source}\ntype commit\ntag ${plan.ref.slice('refs/tags/'.length)}\n`;
}

function verifyTag(intent: TagIntent, approvedAt: string) {
  assert.match(intent.object, objectId, 'Invalid tag object ID.');
  const raw = git(['cat-file', 'tag', intent.object]).stdout;
  const header = tagHeader(intent.plan);
  const tagger = /^tagger [^\n]+ (\d+) [+-]\d{4}\n\n/.exec(raw.slice(header.length));
  assert.ok(raw.startsWith(header) && tagger && raw === header + tagger[0] + tagMessage(intent.plan) &&
    Number(tagger[1]) >= Math.floor(Date.parse(approvedAt) / 1000),
  'Local tag object does not match the approved source, candidate, digest and chronology.');
  assert.equal(git(['hash-object', '-t', 'tag', '--stdin'], raw).stdout.trim(), intent.object,
    'Local tag object hash does not match.');
}

function verifyOrigin(origin: string) {
  assert.equal(git(['remote', 'get-url', '--all', 'origin']).stdout.trim(), origin,
    'Release origin has multiple read destinations.');
  assert.equal(git(['remote', 'get-url', '--push', '--all', 'origin']).stdout.trim(), origin,
    'Release origin push destination differs from the verified read destination.');
}

async function reconcile(attempt: SavedAttempt, report: string, checked: (step: string) => void, publishing = false) {
  const {directory, source} = attempt;
  assert.ok(!source.branch.startsWith('refs/heads/release-candidates/'), 'The source branch is reserved for candidate artifacts.');
  const status = qualificationState(attempt, report);
  if (status.state === 'blocked') throw Error('Qualification incomplete: ' + status.gaps.join('; '));
  assert.ok(status.state === 'qualified' && hasEvidence(directory, 'local-candidate.json'),
    'Finish saving the qualified local candidate before review.');
  archiveBytes(attempt.archivePath, attempt.provenance);
  checked('retained qualification evidence verified');

  const key = candidateKey(attempt, report);
  const consumer = readRecord<ConsumerReview>(directory, 'consumer-review');
  if (consumer) assert.deepStrictEqual(consumer, {candidate: key, reviewer: identity(consumer.reviewer),
    reviewedAt: timestamp(consumer.reviewedAt, attempt.provenance.builtAt)}, 'Consumer review does not match this candidate.');
  const candidate = readCandidate(attempt, consumer);
  if (candidate) checked('local approval and four-file candidate verified');
  const privacy = readRecord<{commit: string; reviewer: string}>(directory, 'privacy-review');
  if (privacy) assert.deepStrictEqual(privacy, {commit: candidate?.commit, reviewer: identity(privacy.reviewer)},
    'Privacy review does not cover this candidate commit.');
  const sourceIntent = readRecord<PushPlan>(directory, 'push-source');
  const candidateIntent = readRecord<PushPlan>(directory, 'push-candidate');
  const tagIntent = readRecord<TagIntent>(directory, 'tag-intent');
  const tagDone = readRecord<{object: string}>(directory, 'tag-verified');
  if (!candidate) assert.ok(!sourceIntent && !candidateIntent && !tagIntent && !tagDone &&
    !readRecord(directory, 'push-source-verified') && !readRecord(directory, 'push-candidate-verified'),
  'Git operation has no verified candidate approval.');
  if (candidateIntent) assert.ok(privacy, 'Candidate push has no privacy review.');
  if (tagIntent) {
    assert.ok(candidate, 'Tag has no approved candidate.');
    assert.deepStrictEqual(tagIntent.plan, tagPlan(attempt, candidate), 'Saved tag permission no longer matches.');
    verifyTag(tagIntent, candidate.approval.approvedAt);
  }

  const observed = await releaseSource(attempt.review, attempt.reviewId, source.source, {
    candidate: candidateIntent ? candidate?.commit : undefined, tagObject: tagIntent?.object,
    publicationIntegrity: publishing && tagIntent ? attempt.provenance.integrity : undefined,
  });
  const {origin, evidence, candidateRef} = observed;
  verifyOrigin(origin);
  const actualSource = evidence.remote.sourceRef;
  evidence.remote.sourceRef = source.remote.sourceRef;
  assert.deepStrictEqual(evidence, source, 'Reviewed source or relevant release inventory changed.');
  const localTag = readPhysicalRef('refs/tags/v' + source.version);
  assert.ok(!localTag || localTag === tagIntent?.object, 'Conflicting local release tag.');
  checked('qualification verified');
  const summary = {...key, qualification: status.report, archive: attempt.archivePath,
    provenance: join(directory, 'provenance.json')};
  if (!consumer || !candidate) {
    assert.equal(actualSource, source.remote.sourceRef, 'Unexpected change to the remote source branch.');
    if (consumer) checked('consumer review verified');
    return {summary, key, consumer, next: consumer ? 'approve' : 'confirm-consumer'} as const;
  }
  checked('candidate approval and four-file commit verified');
  const sourcePush = pushPlan('push-source', origin, source.branch, source.source, source.remote.sourceRef,
    candidate.approvalSha256);
  const candidatePush = pushPlan('push-candidate', origin, 'refs/heads/release-candidates/v' + source.version,
    candidate.commit, null, candidate.approvalSha256);
  const sourceShared = pushState(directory, sourcePush, actualSource);
  const candidateShared = pushState(directory, candidatePush, candidateRef);
  assert.ok(sourceShared || !candidateIntent, 'Source ref changed after the candidate push was authorized.');
  assert.ok(candidateShared || !tagIntent, 'Candidate ref changed after the tag was authorized.');
  if (tagDone) assert.ok(tagIntent && localTag && tagDone.object === localTag, 'Previously verified local tag changed.');
  if (privacy) checked('four-file privacy review verified');
  if (sourceShared) checked('remote source verified');
  if (candidateShared) checked('remote candidate verified');
  if (localTag) checked('local annotated tag verified');

  const next = !privacy ? 'confirm-privacy' : !sourceShared ? 'push-source' :
    !candidateShared ? 'push-candidate' : localTag ? 'tag-ready' : 'create-tag';
  const operation = next === 'push-source' ? sourcePush : next === 'push-candidate' ? candidatePush :
    next === 'create-tag' ? tagPlan(attempt, candidate) : undefined;
  return {summary, key, consumer, candidate, privacy, sourceShared, candidateShared, localTag, operation, next,
    sourceIntent, candidateIntent, tagIntent, observed};
}

function openAttempt(path: string, id: string, report: string) {
  assert.match(report, hashPattern, 'Supply the retained qualification report SHA-256.');
  repository();
  const directory = outside(path);
  assert.equal(realpathSync(directory), directory, 'Use the physical attempt directory path.');
  const attempt = readAttempt(directory, id);
  assert.match(attempt.source.source, objectId, 'The release handoff requires a 40-character Git object ID.');
  return attempt;
}

export async function publicationHandoff(path: string, id: string, report: string, checked: (step: string) => void) {
  const attempt = openAttempt(path, id, report);
  const state = await reconcile(attempt, report, checked, true);
  assert.ok(state.next === 'tag-ready' && state.localTag && state.tagIntent && state.candidate && state.observed,
    'Finish the local candidate handoff before publication.');
  recordVerifiedWrites(attempt.directory, state);
  return {attempt, summary: state.summary, candidate: state.candidate, tag: state.tagIntent, observed: state.observed};
}

function recordVerifiedWrites(directory: string, state: Awaited<ReturnType<typeof reconcile>>) {
  for (const [intent, matches] of [[state.sourceIntent, state.sourceShared],
    [state.candidateIntent, state.candidateShared]] as const) {
    if (!intent || !matches) continue;
    const name = intent.action + '-verified';
    if (!readRecord(directory, name)) record(directory, name, {operation: digest(intent)});
  }
  if (state.localTag && !readRecord(directory, 'tag-verified'))
    record(directory, 'tag-verified', {object: state.localTag});
}

function push(directory: string, plan: PushPlan, candidate: NonNullable<ReturnType<typeof readCandidate>>) {
  verifyOrigin(plan.url);
  if (plan.action === 'push-source' && plan.previous)
    git(['merge-base', '--is-ancestor', plan.previous, plan.commit]);
  if (!readRecord(directory, plan.action)) record(directory, plan.action, plan);
  // One explicit refspec and a compare-and-swap lease. In particular, never
  // follow local tags even if the checkout enables push.followTags.
  const options = plan.action === 'push-candidate' ? {alternate: join(candidate.repo, 'objects')} : {};
  pushRef(plan.url, plan.ref, plan.commit, plan.previous, options);
}

export function pushRef(url: string, ref: string, object: string, previous: string | null, options = {}) {
  git(pushCommand(url, ref, object, previous), undefined, options);
}

export function pushReleaseTag(url: string, ref: string, object: string) {
  assert.ok(ref.startsWith('refs/tags/') && objectId.test(object), 'Expected the approved annotated tag.');
  const result = git(pushCommand(url, ref, object, null, ['--porcelain']), undefined, {allowed: [0, 1], locale: 'C'});
  if (result.status === 0) return;
  // Sideband text goes to stderr. Require the complete porcelain response
  // for the single ref, with a refusal and a finished report.
  const [destination, row, end, ...extraLines] = result.stdout.trimEnd().split('\n');
  if (destination.startsWith('To ') && end === 'Done' && extraLines.length === 0) {
    const [flag, refspec, summary, ...extra] = row.split('\t');
    if (flag === '!' && refspec === object + ':' + ref && extra.length === 0 &&
        /^\[(?:remote )?rejected\](?: \([^\r\n]+\))?$/.test(summary)) {
      return {kind: 'git-refused' as const, ref, object};
    }
  }
  throw Error('Git tag push outcome is unresolved: ' + (result.stderr.trim() || result.status));
}

function pushCommand(url: string, ref: string, object: string, previous: string | null, flags: string[] = []) {
  verifyOrigin(url);
  // Use a command-scoped remote with no fetch refspec, so the push cannot
  // update local tracking refs. An explicit push URL disables pushInsteadOf.
  const remote = 'mad-openspec-handoff';
  const names = git(['remote']).stdout.trim().split('\n');
  assert.ok(!names.includes(remote), 'A configured remote occupies the handoff transport name.');
  const transport = ['-c', 'remote.' + remote + '.url=' + url,
    '-c', 'remote.' + remote + '.pushurl=' + url];
  assert.equal(git([...transport, 'ls-remote', '--get-url', remote]).stdout.trim(), url,
    'The handoff transport rewrites the approved destination.');
  return [...transport, 'push', '--no-follow-tags', '--recurse-submodules=no', ...flags,
    '--force-with-lease=' + ref + ':' + (previous ?? ''), remote, object + ':' + ref];
}

function createTag(directory: string, plan: TagPlan, approvedAt: string, intent?: TagIntent) {
  if (!intent) {
    const tagger = git(['var', 'GIT_COMMITTER_IDENT']).stdout.trimEnd();
    const object = git(['mktag'], tagHeader(plan) + 'tagger ' + tagger + '\n\n' + tagMessage(plan)).stdout.trim();
    intent = {plan, object};
    verifyTag(intent, approvedAt);
    record(directory, 'tag-intent', intent);
  }
  git(['update-ref', '--no-deref', plan.ref, intent.object, '0'.repeat(40)]);
  return intent.object;
}

async function run(args: string[], checked: (step: string) => void) {
  const [action, path, id, report, decision, actor] = args;
  const named = ['confirm-consumer', 'approve', 'confirm-privacy'].includes(action);
  const operations = ['push-source', 'push-candidate', 'create-tag'];
  assert.ok((action === 'resume' && args.length === 4) || (named && args.length === 6) ||
    (operations.includes(action) && args.length === 5),
  'Usage: release-approval.ts resume|confirm-consumer|approve|confirm-privacy|push-source|push-candidate|create-tag ' +
    '<attempt-dir> <attempt-id> <report-sha256> [decision-id [reviewer-or-maintainer]]');
  const attempt = openAttempt(path, id, report);
  const {directory} = attempt;
  let state = await reconcile(attempt, report, checked);
  if (action !== 'resume') {
    assert.equal(action, state.next, 'Action is unavailable. Reconcile and obtain permission for the current step.');
    const {key, consumer, candidate, operation} = state;
    if (action === 'confirm-consumer') {
      assert.equal(decision, digest(key), 'Consumer decision refers to different evidence.');
      const review = {candidate: key, reviewer: identity(actor),
        reviewedAt: timestamp(now(), attempt.provenance.builtAt)};
      record(directory, 'consumer-review', review);
    } else if (action === 'approve') {
      assert.ok(consumer);
      assert.equal(decision, digest(consumer), 'Approval refers to a different consumer review or candidate.');
      assemble(attempt, approvalRecord(attempt, consumer, actor, now()));
    } else if (action === 'confirm-privacy') {
      assert.ok(candidate);
      assert.equal(decision, candidate.commit, 'Privacy decision refers to a different candidate commit.');
      record(directory, 'privacy-review', {commit: candidate.commit, reviewer: identity(actor)});
    } else {
      assert.ok(candidate && operation);
      assert.equal(decision, digest(operation), 'Decision does not authorize this exact Git operation.');
      if (operation.action === 'create-tag') {
        const object = createTag(directory, operation, candidate.approval.approvedAt, state.tagIntent);
        state = await reconcile(attempt, report, checked);
        assert.equal(state.localTag, object, 'Local tag could not be verified after creation.');
      } else {
        push(directory, operation, candidate);
        state = await reconcile(attempt, report, checked);
        assert.ok(operation.action === 'push-source' ? state.sourceShared : state.candidateShared,
          'Remote did not retain the approved commit.');
      }
    }
    if (named) state = await reconcile(attempt, report, checked);
  }
  recordVerifiedWrites(directory, state);
  const {summary, key, consumer, candidate, privacy, sourceShared, candidateShared, localTag, operation, next} = state;
  const decisionId = next === 'confirm-consumer' ? digest(key) : next === 'approve' ? digest(consumer) :
    next === 'confirm-privacy' ? candidate?.commit : operation ? digest(operation) : undefined;
  return {next, decisionId, ...summary, consumer, approval: candidate?.approval, approvalPath: candidate?.approvalPath,
    candidateCommit: candidate?.commit, candidateRepository: candidate?.repo, privacy, sourceShared, candidateShared,
    localTag, operation};
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  let lastVerified = 'none';
  try {
    const result = await run(process.argv.slice(2), step => {lastVerified = step;});
    console.log(json({lastVerified, ...result}).trimEnd());
  } catch (error) {
    console.error('Last verified step: ' + lastVerified + '. ' + (error as Error).message);
    process.exitCode = 1;
  }
}
