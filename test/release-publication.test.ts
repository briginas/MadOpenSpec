import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, unlinkSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {observeRun} from '../.agents/skills/mad-openspec-release/scripts/release-actions.ts';
import type {Run} from '../.agents/skills/mad-openspec-release/scripts/release-actions.ts';
import {
  archiveIntegrity, githubApi, publishedArchive, releaseNotes, releaseWorkflow,
} from '../scripts/release-evidence.ts';
import {observeRelease} from '../scripts/release-draft.ts';
import {readRecord, record} from '../.agents/skills/mad-openspec-release/scripts/release-approval-records.ts';
import {digest} from '../.agents/skills/mad-openspec-release/scripts/release-publication-attempts.ts';
import {publicationFixture} from './helpers/release-publication.ts';

test('publication checks registry SRI and the exact downloaded bytes', async () => {
  const registry = 'https://npm.example/';
  const archive = Buffer.from('approved archive');
  const tarball = registry + 'mad-openspec/-/mad-openspec-1.2.3.tgz';
  const info = {name: 'mad-openspec', version: '1.2.3', dist: {integrity: archiveIntegrity(archive), tarball}};
  let downloads = 0;
  let actual = archive;
  const request: typeof fetch = async input => {
    if (String(input) === registry + 'mad-openspec/1.2.3') return Response.json(info);
    assert.equal(String(input), tarball);
    downloads++;
    return new Response(new Uint8Array(actual));
  };
  assert.deepStrictEqual(await publishedArchive(registry, '1.2.3', archive, request),
    {bytes: archive, integrity: info.dist.integrity, tarball});
  actual = Buffer.from('other archive');
  await assert.rejects(publishedArchive(registry, '1.2.3', archive, request), /Downloaded registry archive differs/);
  info.dist.integrity = archiveIntegrity(actual);
  await assert.rejects(publishedArchive(registry, '1.2.3', archive, request), /Registry integrity differs/);
  assert.equal(downloads, 2);
  assert.equal(await publishedArchive(registry, '1.2.3', archive, async () => new Response(null, {status: 404})), undefined);
  await assert.rejects(publishedArchive(registry, '1.2.3', archive, async () =>
    new Response(null, {status: 503})), /HTTP 503/);
});

test('GitHub Release checks the tagged notes and downloaded qualification report', async () => {
  const report = Buffer.from('approved report');
  const hash = createHash('sha256').update(report).digest('hex');
  const expected = 'Checked changes\n\n```md\n## Example\n[1.2.3]: example\n```\n\nRetain upgrade instructions.';
  const notes = releaseNotes('# Changelog\n\n## [2.0.0] - New\n\nNewer\n\n## [1.2.3] - Old\n\n' +
    expected + '\n\n[1.2.3]: link\n[2.0.0]: link', '1.2.3');
  assert.equal(notes, expected);
  const release = {id: 20, tag_name: 'v1.2.3', name: 'v1.2.3', body: notes, draft: false, prerelease: false,
    assets: [{id: 21, name: 'qualification.md', state: 'uploaded'}]};
  let bytes = report;
  const github = githubApi('test/rehearsal', 'synthetic', async input => {
    const path = new URL(String(input)).pathname;
    if (path === '/repos/test/rehearsal') return Response.json({full_name: 'test/rehearsal', permissions: {push: true}});
    if (path.endsWith('/releases')) return Response.json([release]);
    if (path.endsWith('/releases/tags/v1.2.3') || path.endsWith('/releases/20')) return Response.json(release);
    if (path.endsWith('/releases/20/assets')) return Response.json(release.assets);
    assert.ok(path.endsWith('/releases/assets/21'));
    return new Response(new Uint8Array(bytes));
  });
  const observe = () => observeRelease(github, {tag: 'v1.2.3', object: 'a'.repeat(40), source: 'b'.repeat(40),
    candidate: 'c'.repeat(40), integrity: archiveIntegrity(report), notes, reportSha256: hash});
  assert.deepStrictEqual(await observe(), {kind: 'published', release: {id: 20, asset: 21, reportSha256: hash}});
  release.name = 'Different title';
  await assert.rejects(observe(), /identity differs/);
  release.name = release.tag_name;
  release.body = 'Newer';
  await assert.rejects(observe(), /notes differ/);
  release.body = notes;
  bytes = Buffer.from('different report');
  await assert.rejects(observe(), /report differs/);
  release.assets.length = 0;
  await assert.rejects(observe(), /Expected exactly one completed/);
});

test('Actions evidence follows one workflow, run and attempt and requires installed checks', async () => {
  const repo = {full_name: 'test/rehearsal'};
  const run: Run = {id: 51, run_attempt: 1, workflow_id: 84, path: releaseWorkflow + '@refs/heads/main',
    event: 'workflow_dispatch', head_branch: 'main', head_sha: 'f'.repeat(40),
    display_title: 'Release v1.2.3 / synthetic-decision', created_at: '2026-01-03T00:00:00Z',
    repository: repo, head_repository: repo, status: 'completed', conclusion: 'failure'};
  const step = (name: string, conclusion = 'success') => ({name, status: 'completed', conclusion});
  const jobs = ['check / check', 'package', 'publish', 'release'].map((name, i) => ({
    id: i + 1, name, run_id: 51, head_sha: run.head_sha, status: 'completed',
    conclusion: i < 2 ? 'success' : i === 2 ? 'failure' : 'skipped',
    steps: i === 1 ? [
      step('Verify installed profiles, legacy refusal, closure and inspection refusal'),
      step('Recheck the approved archive before handoff'),
    ] : i === 2 ? [step('Run actions/download-artifact@v4', 'failure')] : [],
  }));
  const github = githubApi(repo.full_name, 'synthetic', async input => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith('/actions/runs/51')) return Response.json(run);
    assert.ok(path.endsWith('/actions/runs/51/attempts/1/jobs'));
    return Response.json({total_count: jobs.length, jobs});
  });
  const observe = () => observeRun(github, run, 84, 'workflow_dispatch', 'main', [run.head_sha],
    'Release v1.2.3 / synthetic-decision');
  const failed = await observe();
  assert.ok(failed.packageVerified);
  assert.equal(failed.published, false);
  assert.deepStrictEqual(failed.jobs[2].affectedSteps, ['Run actions/download-artifact@v4']);
  jobs[2].conclusion = 'success';
  jobs[3].conclusion = 'success';
  assert.ok((await observe()).releaseVerified);
  jobs[1].steps.pop();
  assert.equal((await observe()).releaseVerified, false);
  run.run_attempt = 2;
  await assert.rejects(observe(), /Unexpected Actions rerun attempt/);
  run.run_attempt = 1;
  run.display_title = 'Release v1.2.3 / another-decision';
  await assert.rejects(observe(), /does not match the recorded trigger/);
});

type Offer = {attemptId: string; effectsId: string; triggerId: string};
const decisions = (offer: Offer) => [offer.effectsId, offer.triggerId];
const failRun = (run: Run) => {run.status = 'completed'; run.conclusion = 'failure';};

test('one new authorized tag push follows a confirmed refusal across processes', async t => {
  const f = await publicationFixture(t);
  await f.put('staged.txt', 'staged fixture edit\n');
  f.git('add', 'staged.txt');
  await f.put('staged.txt', 'subsequent unstaged fixture edit\n');
  await f.put('unknown.txt', 'untracked fixture bytes\n');
  const work = () => [f.git('status', '--porcelain'), f.git('diff', '--cached', '--binary'), f.git('diff', '--binary')];
  const originalWork = work();
  const digests = f.releaseDigests();
  const initial = await f.call();
  assert.equal(initial.next, 'push-tag');
  assert.deepEqual(initial, await f.call());
  for (const pair of [[], [initial.effectsId], ['', initial.triggerId], [initial.effectsId, ''], ['yes', 'yes']]) {
    await assert.rejects(f.call('push-tag', pair), /Usage|Explicit authorization/);
  }
  assert.deepEqual(f.pushCalls(), []);

  writeFileSync(f.refusalPath, '');
  const refused = await f.call('push-tag', decisions(initial));
  assert.equal(refused.next, 'push-tag');
  assert.equal(refused.priorRefusal.attemptId, initial.attemptId);
  assert.deepEqual(refused.priorRefusal.evidence, {kind: 'git-refused', ref: f.ref, object: f.object});
  assert.deepEqual(readRecord(f.attempt.directory, 'release-tag-push-refused'), refused.priorRefusal);
  assert.notEqual(refused.attemptId, initial.attemptId);
  assert.notDeepEqual(decisions(refused), decisions(initial));
  assert.equal(f.remoteGit('for-each-ref', f.ref), '');
  assert.deepEqual(f.pushWrites(), []);
  unlinkSync(f.refusalPath);
  assert.deepEqual(await f.call(), refused);
  assert.deepEqual(await f.call(), refused);

  for (const pair of [decisions(initial), [refused.effectsId, initial.triggerId], [initial.effectsId, refused.triggerId]]) {
    await assert.rejects(f.call('push-tag', pair), /Explicit authorization/);
  }
  const report = readFileSync(f.reportPath);
  writeFileSync(f.reportPath, 'Edited qualification report');
  await assert.rejects(f.call('push-tag', decisions(refused)), /Evidence digest mismatch/);
  writeFileSync(f.reportPath, report);
  assert.equal(f.pushCalls().length, 1);

  f.synchronizeClaims();
  const concurrent = await Promise.allSettled(['first', 'second'].map(client =>
    f.call('push-tag', decisions(refused), {MAD_PUBLICATION_CLIENT: client, MAD_PUBLICATION_PUSH: 'lose-response'})));
  const failures = concurrent.map(outcome => {
    assert.equal(outcome.status, 'rejected');
    return outcome.reason.message;
  });
  assert.equal(failures.filter(message => /Simulated lost Git response/.test(message)).length, 1);
  assert.equal(failures.filter(message => /EEXIST|ENOTEMPTY/.test(message)).length, 1);
  const update = '0'.repeat(40) + ' ' + f.object + ' ' + f.ref;
  assert.deepEqual(f.pushRequests(), [update, update]);
  assert.deepEqual(f.pushWrites(), [update]);
  assert.deepEqual(f.pushCalls(), Array(2).fill({origin: f.remote, ref: f.ref, object: f.object}));
  assert.equal(f.remoteGit('rev-parse', f.ref), f.object);
  const pending = await f.call();
  assert.equal(pending.next, 'await-push-run');
  assert.equal(pending.triggerAttemptId, refused.attemptId);
  assert.equal((await f.call()).next, 'await-push-run');
  await assert.rejects(f.call('push-tag', decisions(refused)), /Wait for the matching tag push run/);

  const run = f.addRun('push');
  const monitoring = await f.call();
  assert.equal(monitoring.next, 'monitor');
  assert.equal(monitoring.run.id, run.id);
  assert.equal(monitoring.run.attempt, 1);
  assert.equal(monitoring.triggerAttemptId, refused.attemptId);
  await assert.rejects(f.call('dispatch', decisions(refused)), /Follow the matching run/);
  assert.equal(f.dispatchCalls.length, 0);
  assert.deepEqual(work(), originalWork);
  assert.equal(await f.read('unknown.txt'), 'untracked fixture bytes\n');
  assert.deepEqual(f.releaseDigests(), digests);
});

test('dispatch retries use new requests and reconcile late and active runs with verified npm bytes', async t => {
  const f = await publicationFixture(t);
  const tagOffer = await f.call();
  assert.equal((await f.call('push-tag', decisions(tagOffer))).next, 'await-push-run');
  const failed = f.addRun('push');
  failRun(failed);
  const initial = await f.call();
  assert.equal(initial.next, 'dispatch');
  assert.equal(initial.run.id, failed.id);
  assert.deepEqual(initial.run.jobs[2].affectedSteps, ['Run actions/download-artifact@v4']);
  for (const pair of [[], [initial.effectsId], ['', initial.triggerId], [initial.effectsId, ''], ['да', 'да']]) {
    await assert.rejects(f.call('dispatch', pair), /Usage|Explicit authorization/);
  }
  assert.equal(f.dispatchCalls.length, 0);

  const history = 'release-dispatch-' + failed.id + '-1';
  const afterFirst = await f.call('dispatch', decisions(initial));
  assert.equal(afterFirst.next, 'dispatch');
  assert.deepEqual(afterFirst.priorRefusal,
    readRecord(f.attempt.directory, history + '-refused'));
  assert.deepEqual(afterFirst.priorRefusal.evidence, {kind: 'dispatch-validation', status: 422});
  assert.equal(afterFirst.priorRefusal.attemptId, initial.attemptId);
  assert.deepEqual(afterFirst, await f.call());
  const conflict = f.addRun('workflow_dispatch', f.dispatchCalls[0]);
  await assert.rejects(f.call(), /contradicts a recorded dispatch refusal/);
  conflict.display_title = 'Unrelated workflow dispatch';
  assert.deepEqual(afterFirst, await f.call());
  for (const pair of [decisions(initial), [afterFirst.effectsId, initial.triggerId], [initial.effectsId, afterFirst.triggerId]]) {
    await assert.rejects(f.call('dispatch', pair), /Explicit authorization/);
  }
  assert.equal(f.dispatchCalls.length, 1);

  const afterSecond = await f.call('dispatch', decisions(afterFirst));
  assert.equal(afterSecond.next, 'dispatch');
  assert.equal(afterSecond.priorRefusal.attemptId, afterFirst.attemptId);
  assert.deepEqual(afterSecond.priorRefusal, readRecord(f.attempt.directory, history + '-try-2-refused'));
  assert.equal(new Set([initial.attemptId, afterFirst.attemptId, afterSecond.attemptId]).size, 3);
  assert.deepEqual(f.dispatchCalls.map(call => call.inputs.request), [initial.attemptId, afterFirst.attemptId]);
  for (const {ref, inputs} of f.dispatchCalls) {
    assert.equal(ref, 'main');
    assert.equal(inputs.tag, f.tag);
    assert.equal(inputs['tag-object'], f.object);
    assert.equal(inputs['main-source'], f.source);
    assert.equal(inputs['publish-if-missing'], true);
  }
  assert.deepEqual(f.acceptedDispatches, []);

  const candidateRef = 'refs/heads/release-candidates/' + f.tag;
  const candidate = f.remoteGit('rev-parse', candidateRef);
  f.remoteGit('update-ref', candidateRef, f.source, candidate);
  await assert.rejects(f.call('dispatch', decisions(afterSecond)), /conflicting candidate ref|Conflicting candidate branch/);
  f.remoteGit('update-ref', candidateRef, candidate, f.source);
  f.changeWorkflow(Buffer.from('different workflow').toString('base64'));
  await assert.rejects(f.call('dispatch', decisions(afterSecond)), /workflow on main differs/);
  f.changeWorkflow();
  f.setRegistry(true, Buffer.from('different archive'));
  await assert.rejects(f.call('dispatch', decisions(afterSecond)), /Downloaded registry archive differs/);
  f.setRegistry(true, undefined, 'sha512-' + 'A'.repeat(86) + '==');
  await assert.rejects(f.call('dispatch', decisions(afterSecond)), /Registry integrity differs/);
  f.setRegistry(true);
  const releaseOnly = await f.call();
  assert.equal(releaseOnly.operation.failedRun, failed.id);
  assert.equal(releaseOnly.operation.failedAttempt, 1);
  assert.equal(releaseOnly.operation.publishIfMissing, false);
  assert.deepEqual(releaseOnly.effects, ['verify the existing npm archive', 'create the GitHub Release']);
  await assert.rejects(f.call('dispatch', decisions(afterSecond)), /Explicit authorization/);
  f.replaceArchiveAfterDownload(Buffer.from('changed after initial reconciliation'));
  await assert.rejects(f.call('dispatch', decisions(releaseOnly)), /Downloaded registry archive differs/);
  f.setRegistry(true);
  assert.deepEqual(releaseOnly, await f.call());
  assert.equal(f.dispatchCalls.length, 2);

  f.dispatchAs('accepted');
  const pending = await f.call('dispatch', decisions(releaseOnly));
  assert.equal(pending.next, 'await-dispatch-run');
  assert.equal(pending.request, releaseOnly.attemptId);
  assert.equal(pending.acceptedRun, f.acceptedDispatches[0]);
  assert.match(pending.nextAction, /accepted dispatch run/);
  assert.deepEqual(await f.call(), pending);
  await assert.rejects(f.call('dispatch', decisions(releaseOnly)), /Wait for the accepted dispatch run/);
  const accepted = f.runs.find(run => run.id === pending.acceptedRun)!;
  f.hidden.delete(accepted.id);
  const duplicate = f.addRun('workflow_dispatch', f.dispatchCalls.at(-1));
  await assert.rejects(f.call(), /Multiple runs match the saved dispatch/);
  duplicate.display_title = 'Unrelated dispatch';
  const queued = await f.call();
  assert.equal(queued.next, 'monitor');
  assert.equal(queued.run.id, accepted.id);
  assert.equal(queued.triggerAttemptId, releaseOnly.attemptId);
  assert.match(accepted.display_title, new RegExp(releaseOnly.attemptId + '$'));
  accepted.status = 'in_progress';
  const active = await f.call();
  assert.equal(active.next, 'monitor');
  assert.equal(active.run.jobs[2].status, 'in_progress');
  await assert.rejects(f.call('dispatch', decisions(releaseOnly)), /Follow the matching run/);
  assert.equal(f.dispatchCalls.length, 3);

  failRun(accepted);
  const next = await f.call();
  assert.equal(next.operation.failedRun, accepted.id);
  f.dispatchAs('lost');
  await assert.rejects(f.call('dispatch', decisions(next)), /fetch failed/);
  const lost = await f.call();
  assert.equal(lost.next, 'await-dispatch-run');
  assert.equal(lost.request, next.attemptId);
  assert.match(lost.nextAction, /outcome is unresolved/);
  assert.deepEqual(lost, await f.call());
  const late = f.runs.find(run => run.id === f.acceptedDispatches[1])!;
  f.hidden.delete(late.id);
  assert.equal((await f.call()).run.id, late.id);
  late.status = 'completed';
  late.conclusion = 'success';
  f.publishRelease();
  assert.equal((await f.call()).next, 'verify-install');
  assert.equal((await f.call('verify-install')).next, 'complete');
  assert.equal((await f.call()).next, 'complete');
  await assert.rejects(f.call('dispatch', decisions(next)), /Release and isolated installation verified/);
  assert.deepEqual(f.dispatchCalls.map(call => call.inputs['publish-if-missing']), [true, true, false, false]);
  assert.equal(new Set(f.dispatchCalls.map(call => call.inputs.request)).size, 4);
  assert.equal(f.acceptedDispatches.length, 2);
  assert.equal(f.pushWrites().length, 1);
});

test('a timeout and a legacy tag intent remain pending without another push', async t => {
  const f = await publicationFixture(t);
  const initial = await f.call();
  await assert.rejects(f.call('push-tag', decisions(initial), {MAD_PUBLICATION_PUSH: 'timeout'}), /Simulated Git timeout/);
  const pending = await f.call();
  assert.equal(pending.next, 'await-tag-push');
  assert.match(pending.lastVerified, /local annotated tag verified/);
  assert.match(pending.nextAction, /outcome is unresolved/);
  assert.deepEqual(pending, await f.call());
  assert.equal(readRecord(f.attempt.directory, 'release-tag-push-refused'), undefined);
  assert.deepEqual(f.pushWrites(), []);
  assert.equal(f.pushCalls().length, 1);

  // Emulate the intent file retained by 8.4, before attempt-specific decisions
  // and outcome records existed.
  const file = join(f.attempt.directory, 'release-tag-push/record.json');
  const legacy = {operation: initial.operation, createdAt: new Date().toISOString()};
  writeFileSync(file, JSON.stringify(legacy));
  const legacyPending = await f.call();
  assert.equal(legacyPending.next, 'await-tag-push');
  assert.equal(legacyPending.triggerAttemptId, digest(legacy.operation));
  assert.deepEqual(legacyPending, await f.call());
  await assert.rejects(f.call('push-tag', decisions(initial)), /outcome is unresolved/);
  assert.equal(f.pushCalls().length, 1);

  // Simulate the late visibility of a write from that earlier session.
  f.git('push', '--quiet', 'origin', f.object + ':' + f.ref);
  assert.equal((await f.call()).next, 'await-push-run');
  const parent = f.addRun('push');
  failRun(parent);
  const recovery = await f.call();
  const request = digest(recovery.operation);
  record(f.attempt.directory, 'release-dispatch-' + parent.id + '-1',
    {operation: recovery.operation, createdAt: new Date().toISOString()});
  assert.equal((await f.call()).request, request);
  assert.equal((await f.call()).next, 'await-dispatch-run');
  assert.deepEqual(f.dispatchCalls, []);
  const old = f.addRun('workflow_dispatch', {ref: 'main', inputs: {tag: f.tag, request, 'tag-object': f.object,
    'main-source': f.source, 'publish-if-missing': true}});
  const monitored = await f.call();
  assert.equal(monitored.next, 'monitor');
  assert.equal(monitored.run.id, old.id);
  assert.equal(monitored.triggerAttemptId, request);
});

test('a generic Git failure stays pending even when origin has no tag', async t => {
  const f = await publicationFixture(t);
  const initial = await f.call();
  const hook = join(f.root, '.git/hooks/pre-push');
  writeFileSync(hook, '#!/bin/sh\necho "simulated generic transport error" >&2\nexit 1\n', {mode: 0o700});
  await assert.rejects(f.call('push-tag', decisions(initial)), /outcome is unresolved.*simulated generic transport error/);
  unlinkSync(hook);
  const pending = await f.call();
  assert.equal(pending.next, 'await-tag-push');
  assert.deepEqual(await f.call(), pending);
  assert.equal(readRecord(f.attempt.directory, 'release-tag-push-refused'), undefined);
  assert.deepEqual(f.pushRequests(), []);
  assert.equal(f.pushCalls().length, 1);
});

for (const mode of ['unavailable', 'generic-422'] as const) {
  test('dispatch stays pending after ' + mode + ' without validation proof', async t => {
    const f = await publicationFixture(t);
    const push = await f.call();
    await f.call('push-tag', decisions(push));
    const parent = f.addRun('push');
    failRun(parent);
    const offer = await f.call();
    f.dispatchAs(mode);
    await assert.rejects(f.call('dispatch', decisions(offer)), /HTTP (503|422)/);
    const pending = await f.call();
    assert.equal(pending.next, 'await-dispatch-run');
    assert.equal(pending.request, offer.attemptId);
    assert.deepEqual(await f.call(), pending);
    assert.equal(readRecord(f.attempt.directory, 'release-dispatch-' + parent.id + '-1-refused'), undefined);
    await assert.rejects(f.call('dispatch', decisions(offer)), /outcome is unresolved/);
    assert.equal(f.dispatchCalls.length, 1);
    assert.deepEqual(f.acceptedDispatches, []);
  });
}
