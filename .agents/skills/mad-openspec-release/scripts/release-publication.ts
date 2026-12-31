import assert from 'node:assert/strict';
import {realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {
  githubApi, githubRepository, githubToken, publishedArchive, releaseNotes, releaseWorkflow,
} from '../../../../scripts/release-evidence.ts';
import type {Github} from '../../../../scripts/release-evidence.ts';
import {requireDraftJobs, verifyDraftOrigin} from '../../../../scripts/release-jobs.ts';
import {observeRelease} from '../../../../scripts/release-draft.ts';
import type {Draft, ReleaseHandoff} from '../../../../scripts/release-draft.ts';
import {publicationHandoff, pushReleaseTag} from './release-approval.ts';
import {readRecord, record} from './release-approval-records.ts';
import {activeWorkflow, listRuns, observeRun, positiveId, recoveryMain} from './release-actions.ts';
import {attemptHistory, claimAttempt, digest, recordRefusal, triggerOffer} from './release-publication-attempts.ts';
import {blob} from './release-preparation-git.ts';
import {archiveBytes} from './release-qualification-evidence.ts';
import {json} from './release-qualification-source.ts';

type Handoff = Awaited<ReturnType<typeof publicationHandoff>>;
type Operation = ReturnType<typeof operation>;
type Retry = Operation & {failedRun: number; failedAttempt: number; failure: string; main: string;
  publishIfMissing: boolean; effects: string[]; draft?: Draft};
type Installed = {version: string; readerSha256: string; checks: string[]};

function operation(handoff: Handoff, github: Github, workflow: number) {
  const {tag, summary, candidate, observed} = handoff;
  return {remote: 'origin', url: observed.origin, ref: tag.plan.ref, object: tag.object,
    source: tag.plan.source, candidate: tag.plan.candidate, integrity: tag.plan.integrity,
    archiveSha256: summary.archiveSha256, reportSha256: summary.reportSha256, approval: candidate.approvalSha256,
    repository: github.repository, workflow, workflowPath: releaseWorkflow};
}

function releaseHandoff(exact: Operation, tag: string, version: string): ReleaseHandoff {
  const {object, source, candidate, integrity, reportSha256} = exact;
  return {tag, object, source, candidate, integrity, reportSha256,
    notes: releaseNotes(blob(source, 'CHANGELOG.md'), version)};
}

function requireDecisions(offer: {effectsId: string; triggerId: string}, effects: string, trigger: string) {
  assert.equal(effects, offer.effectsId, 'Explicit authorization of these publication effects is required.');
  assert.equal(trigger, offer.triggerId, 'Explicit authorization of this exact trigger is required.');
}

function verifyRecord<T>(directory: string, name: string, value: T) {
  const saved = readRecord(directory, name);
  if (saved) {
    assert.deepStrictEqual(saved, value, 'Saved evidence differs: ' + name);
    return;
  }
  try {
    record(directory, name, value);
  } catch (error) {
    if (!readRecord(directory, name)) throw error;
  }
  assert.deepStrictEqual(readRecord(directory, name), value, 'Saved evidence differs: ' + name);
}

type Services = {
  github: (origin: string) => Github;
  push: typeof pushReleaseTag;
  registry: typeof publishedArchive;
  install: (handoff: Handoff, bytes: Buffer) => Promise<Installed>;
};

const production: Services = {
  github: origin => githubApi(githubRepository(origin), githubToken()),
  push: pushReleaseTag,
  registry: publishedArchive,
  install: async (handoff, bytes) => {
    const {verifyInstallation} = await import('./release-installed.ts');
    return verifyInstallation(handoff.attempt, bytes);
  },
};

export async function publication(args: string[], checked: (step: string) => void, services = production) {
  const [action, path, id, report, effectsId, triggerId] = args;
  const readOnly = action === 'resume' || action === 'verify-install';
  assert.ok((readOnly && args.length === 4) ||
    (['push-tag', 'dispatch'].includes(action) && args.length === 6),
  'Usage: release-publication.ts resume|push-tag|dispatch|verify-install <attempt-dir> <attempt-id> ' +
    '<report-sha256> [effects-id trigger-id]');
  const inspect = (mode: 'resume' | 'verify-install' = 'resume') =>
    reconcilePublication(path, id, report, mode, checked, services);
  const current = await inspect(action === 'verify-install' ? 'verify-install' : 'resume');
  if (readOnly) return current.state;

  assert.ok('trigger' in current && current.trigger && current.trigger.offer.next === action,
    'nextAction' in current.state ? current.state.nextAction : 'The requested trigger is unavailable.');
  requireDecisions(current.trigger.offer, effectsId, triggerId);
  const live = await inspect();
  assert.ok('trigger' in live && live.trigger && live.trigger.offer.next === action,
    'The release state changed before the trigger.');
  requireDecisions(live.trigger.offer, effectsId, triggerId);
  const {offer, slot, exact, directory, github} = live.trigger;
  const handoff = await publicationHandoff(path, id, report, checked);
  assert.deepStrictEqual(operation(handoff, github, exact.workflow), exact, 'The release handoff changed before the trigger.');
  assert.equal(handoff.observed.remoteTag, offer.next === 'push-tag' ? null : exact.object,
    'Origin tag state changed before the trigger.');
  assert.equal(handoff.observed.targetInInventory, live.trigger.targetInInventory,
    'npm inventory changed before the trigger.');
  const tag = exact.ref.slice('refs/tags/'.length);
  const npm = await services.registry(handoff.observed.registry, handoff.summary.version,
    archiveBytes(handoff.attempt.archivePath, handoff.attempt.provenance));
  assert.equal(Boolean(npm), live.trigger.npmPresent, 'npm publication state changed before the trigger.');
  const evidence = releaseHandoff(exact, tag, handoff.summary.version);
  const release = await observeRelease(github, evidence);
  assert.deepStrictEqual(release, live.trigger.releaseState, 'GitHub Release state changed before the trigger.');
  if (release.kind === 'draft') await verifyDraftOrigin(github, evidence, release.draft.origin);
  claimAttempt(directory, slot, offer.operation, offer);
  if (offer.next === 'push-tag') {
    const refusal = services.push(exact.url, exact.ref, exact.object);
    if (refusal) recordRefusal(directory, slot.key, offer.attemptId, refusal);
  } else {
    const {main, publishIfMissing, draft} = offer.operation;
    const response = await github.dispatchWorkflow(exact.workflow, {ref: 'main', inputs: {
      tag, request: offer.attemptId, 'tag-object': exact.object,
      'main-source': main, 'publish-if-missing': publishIfMissing,
      ...(draft ? {'draft-recovery': JSON.stringify(draft)} : {}),
    }});
    if (response.refusal) recordRefusal(directory, slot.key, offer.attemptId, response.refusal);
    if (response.runId !== undefined) verifyRecord(directory, slot.key + '-accepted', {id: response.runId});
  }
  return (await inspect()).state;
}

async function reconcilePublication(path: string, id: string, report: string, action: 'resume' | 'verify-install',
  checked: (step: string) => void, services: Services) {
  const handoff = await publicationHandoff(path, id, report, checked);
  const {attempt, summary, observed, tag} = handoff;
  const {directory} = attempt;
  const github = services.github(observed.origin);
  const workflow = await activeWorkflow(github);
  const exact = operation(handoff, github, workflow);
  const tagName = tag.plan.ref.slice('refs/tags/'.length);
  const pushes = attemptHistory<Operation>(directory, 'release-tag-push', 'push-tag', saved =>
    assert.deepStrictEqual(saved, exact, 'The saved tag push does not match the live release.'));
  const push = pushes.current;
  const sent = readRecord(directory, 'release-tag-remote');
  const savedPublication = readRecord(directory, 'release-published');
  const savedDraft = readRecord<Pick<Draft, 'id' | 'origin'>>(directory, 'release-draft');
  if (observed.remoteTag) {
    assert.ok(push, 'The remote tag has no matching authorized push with an unresolved or accepted outcome.');
    verifyRecord(directory, 'release-tag-remote', {object: tag.object, trigger: push.attemptId});
    checked('exact remote annotated tag verified');
  } else {
    assert.ok(!sent && !savedPublication && !savedDraft, 'The verified remote tag disappeared.');
  }

  const bytes = archiveBytes(attempt.archivePath, attempt.provenance);
  const npm = await services.registry(observed.registry, summary.version, bytes);
  assert.ok(npm || !observed.targetInInventory, 'npm inventory and version lookup disagree.');
  if (npm) checked('registry integrity and archive bytes verified');
  const triggerContext = {exact, directory, github, targetInInventory: observed.targetInInventory, npmPresent: Boolean(npm)};
  const inspectRelease = () => observeRelease(github, releaseHandoff(exact, tagName, summary.version));
  const runs = await listRuns(github, workflow, tagName, exact.source, tag.object, push?.intent.createdAt);
  assert.ok(runs.pushes.length <= 1, 'Multiple Release push runs match the approved tag.');
  const result = {tag: tagName, ...exact, npm: npm ? {integrity: npm.integrity, tarball: npm.tarball} : null};
  const registry = {url: observed.registry, inInventory: observed.targetInInventory};
  if (!observed.remoteTag) {
    const releaseState = await inspectRelease();
    assert.ok(!npm && releaseState.kind === 'absent' && !runs.pushes.length && !runs.retries.length,
      'Unexpected publication or Actions state before the tag push.');
    if (push) return pending(action, {...result, triggerAttemptId: push.attemptId}, 'await-tag-push',
      'The tag push outcome is unresolved. Wait for evidence of the exact tag on origin.');
    const offer = triggerOffer('push-tag', exact, pushes.slot, {result, registry}, pushes.prior);
    assert.equal(action, 'resume', 'Remote publication has not been verified.');
    return {state: {...result, ...offer}, trigger: {...triggerContext, releaseState, offer, slot: pushes.slot}};
  }

  assert.ok(push);
  const first = runs.pushes[0];
  const savedFirst = readRecord<{id: number; attempt: number}>(directory, 'release-push-run');
  if (!first) {
    assert.ok(!savedFirst && !runs.retries.length && !savedPublication, 'Recorded Release run is missing.');
    return pending(action, {...result, triggerAttemptId: push.attemptId}, 'await-push-run',
      'Wait for the matching tag push run to appear.');
  }
  let run = await observeRun(github, first, workflow, 'push', tagName, [exact.source, tag.object], undefined,
    push.intent.createdAt);
  checked('matching Release workflow run and attempt verified');
  verifyRecord(directory, 'release-push-run', {id: run.id, attempt: run.attempt});
  const creators = new Map([[run.id, run]]);
  const matched = new Set<number>();
  const titleFor = (request: string) => 'Release ' + tagName + ' / ' + request;
  let triggerAttemptId = push.attemptId;
  let history;
  for (;;) {
    history = attemptHistory<Retry>(directory, 'release-dispatch-' + run.id + '-' + run.attempt, 'dispatch', saved => {
      const {failedRun, failedAttempt, failure, main, publishIfMissing, effects, draft, ...target} = saved;
      assert.deepStrictEqual(target, exact, 'Saved dispatch targets different release evidence.');
      assert.ok(failedRun === run.id && failedAttempt === run.attempt && failure === run.conclusion && !run.active &&
        /^[a-f0-9]{40}$/.test(main) && typeof publishIfMissing === 'boolean' &&
        (!draft || (validDraft(draft) && !publishIfMissing)) &&
        digest(effects) === digest(retryEffects(publishIfMissing, draft)),
      'Saved dispatch no longer matches the failed attempt.');
    });
    for (const {attemptId} of history.refused) {
      assert.ok(!runs.retries.some(item => item.display_title === titleFor(attemptId)),
        'An Actions run contradicts a recorded dispatch refusal.');
    }
    if (!history.current) break;
    const {intent, key, attemptId: request} = history.current;
    const title = titleFor(request);
    const candidates = runs.retries.filter(item => item.display_title === title);
    assert.ok(candidates.length <= 1, 'Multiple runs match the saved dispatch.');
    const receipt = readRecord<{id: number}>(directory, key + '-run');
    const accepted = readRecord<{id: number}>(directory, key + '-accepted');
    assert.ok(!accepted || positiveId(accepted.id), 'Invalid accepted dispatch run ID.');
    if (!candidates.length) {
      assert.ok(!receipt && runs.retries.length === matched.size && !savedPublication, 'Dispatch run evidence conflicts.');
      return pending(action, {...result, run, triggerAttemptId, request, acceptedRun: accepted?.id}, 'await-dispatch-run',
        accepted ? 'Wait for the accepted dispatch run to appear.' :
          'Wait for the dispatched run to appear. The request outcome is unresolved.');
    }
    assert.ok(!matched.has(candidates[0].id), 'Dispatch records contain a repeated run.');
    assert.ok(!accepted || accepted.id === candidates[0].id, 'Dispatched run differs from the accepted GitHub run ID.');
    run = await observeRun(github, candidates[0], workflow, 'workflow_dispatch', 'main', [intent.operation.main], title,
      intent.createdAt);
    if (!intent.operation.draft) creators.set(run.id, run);
    triggerAttemptId = request;
    matched.add(run.id);
    verifyRecord(directory, key + '-run', {id: run.id, attempt: run.attempt});
  }
  assert.equal(runs.retries.length, matched.size, 'Unrecognized Release dispatch for this tag.');
  if (run.active) {
    assert.ok(!savedPublication, 'Verified publication now points to an active run.');
    return pending(action, {...result, run, triggerAttemptId}, 'monitor', 'Follow the matching run and attempt to completion.');
  }
  const releaseState = await inspectRelease();
  const release = releaseState.kind === 'published' ? releaseState.release : undefined;
  const draft = releaseState.kind === 'draft' ? releaseState.draft : undefined;
  assert.ok(releaseState.kind === 'absent' || npm, 'GitHub Release exists without the verified npm archive.');
  assert.ok(!savedPublication || release, 'Previously verified publication evidence disappeared.');
  if (savedDraft) {
    assert.equal(draft?.id ?? release?.id, savedDraft.id, 'The verified release draft disappeared or changed identity.');
  }
  if (draft) {
    const creator = creators.get(draft.origin.run);
    const label = 'Release run ' + draft.origin.run + ' attempt ' + draft.origin.attempt;
    assert.ok(creator && creator.attempt === draft.origin.attempt,
      label + ': The draft origin is not a verified authorized Release attempt.');
    requireDraftJobs(creator, label);
    verifyRecord(directory, 'release-draft', {id: draft.id, origin: draft.origin});
    checked('exact GitHub Release draft and attachment state verified');
  }
  const asset = draft?.asset ?? release?.asset;
  const savedAsset = readRecord<{id: number}>(directory, 'release-draft-report');
  assert.ok(!savedAsset || asset === savedAsset.id, 'The verified qualification report attachment disappeared or changed.');
  if (asset && (draft || savedDraft)) {
    verifyRecord(directory, 'release-draft-report', {id: asset});
  }
  const state = {...result, run, triggerAttemptId, release, draft};
  if (release && npm) {
    assert.ok(run.releaseVerified, 'Exact artifacts exist but the matching run lacks verified installed checks and release handoff.');
    verifyRecord(directory, 'release-published', {run: run.id, attempt: run.attempt, tag: tag.object,
      integrity: npm.integrity, release});
    checked('npm and GitHub Release verified');
    const installed = readRecord<{publication: string; checks: Installed}>(directory, 'release-installed');
    const publicationId = digest(readRecord(directory, 'release-published'));
    if (installed) {
      assert.equal(installed.publication, publicationId, 'Installed checks refer to different publication evidence.');
      assert.ok(installed.checks?.version === summary.version &&
        installed.checks.readerSha256 === handoff.candidate.approval.readerSha256 &&
        Array.isArray(installed.checks.checks) && installed.checks.checks.length > 0,
      'Installed verification record does not identify the approved CLI and reader.');
      return pending(action, {...state, installed: installed.checks}, 'complete', 'Release and isolated installation verified.');
    }
    if (action === 'verify-install') {
      const checks = await services.install(handoff, npm.bytes);
      verifyRecord(directory, 'release-installed', {publication: publicationId, checks});
      return {state: {...state, installed: checks, next: 'complete'}};
    }
    return pending(action, state, 'verify-install', 'Verify the exact downloaded archive in a disposable installation.');
  }

  assert.ok(action !== 'verify-install', 'Remote publication has not been verified.');
  if (!['failure', 'timed_out', 'cancelled'].includes(run.conclusion ?? '') ||
      (run.packageVerified && run.jobs.find(job => job.stage === 'publish')?.conclusion === 'skipped')) {
    return pending(action, state, 'investigate', 'Inspect the reported job outcomes and missing publication evidence.');
  }
  const main = await recoveryMain(github);
  const publishIfMissing = !npm;
  const retry: Retry = {...exact, failedRun: run.id, failedAttempt: run.attempt, failure: run.conclusion!,
    main, publishIfMissing, effects: retryEffects(publishIfMissing, draft), ...(draft ? {draft} : {})};
  const offer = triggerOffer('dispatch', retry, history.slot, {state, registry}, history.prior);
  return {state: {...state, ...offer}, trigger: {...triggerContext, releaseState, offer, slot: history.slot}};
}

function validDraft(draft: Draft) {
  return positiveId(draft.id) && positiveId(draft.origin?.run) && positiveId(draft.origin?.attempt) &&
    (draft.asset === null || positiveId(draft.asset));
}

function retryEffects(publishIfMissing: boolean, draft?: Draft) {
  if (draft) return [
    ...(draft.asset === null ? ['upload the approved qualification.md to draft ' + draft.id] : []),
    'publish GitHub Release draft ' + draft.id,
  ];
  return publishIfMissing ? ['publish to npm if the version is absent', 'create the GitHub Release'] :
    ['verify the existing npm archive', 'create the GitHub Release'];
}

function pending<T>(action: string, state: T, next: string, nextAction: string) {
  assert.ok(action === 'resume' || (action === 'verify-install' && next === 'complete'), nextAction);
  return {state: {...state, next, nextAction}};
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  let lastVerified = 'none';
  try {
    const result = await publication(process.argv.slice(2), step => {lastVerified = step;});
    console.log(json({lastVerified, ...result}).trimEnd());
  } catch (error) {
    console.error('Last verified step: ' + lastVerified + '. ' + (error as Error).message);
    process.exitCode = 1;
  }
}
