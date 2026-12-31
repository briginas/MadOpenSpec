import assert from 'node:assert/strict';
import {test} from 'node:test';
import {draftBody} from '../scripts/release-draft.ts';
import {githubApi, sha256Bytes} from '../scripts/release-evidence.ts';
import {publicationFixture, type JobEdit} from './helpers/release-publication.ts';
import {releaseRunner} from './helpers/release-workflow.ts';
import {checkInstallationRecovery} from './helpers/release-installation.ts';
import {syntheticArchive} from './helpers/release-qualification.ts';

const decisions = (offer: {effectsId: string; triggerId: string}) => [offer.effectsId, offer.triggerId];
type Fixture = Awaited<ReturnType<typeof publicationFixture>>;

async function start(f: Fixture) {
  const tag = await f.call();
  assert.equal(tag.next, 'push-tag');
  assert.equal((await f.call('push-tag', decisions(tag))).next, 'await-push-run');
  const run = f.addRun('push');
  run.status = 'in_progress';
  const runner = await releaseRunner(f);
  return {run, runner};
}

async function dispatch(f: Fixture, offer: Parameters<typeof decisions>[0] & {draft?: unknown}) {
  f.dispatchAs('accepted');
  const result = await f.call('dispatch', decisions(offer));
  assert.equal(result.next, 'await-dispatch-run');
  const run = f.runs.find(run => run.id === result.acceptedRun)!;
  f.hidden.delete(run.id);
  const request = f.dispatchCalls.at(-1)!;
  assert.equal(request.inputs['publish-if-missing'], false);
  const recovery = request.inputs['draft-recovery'];
  assert.deepStrictEqual(recovery && JSON.parse(recovery), offer.draft);
  assert.equal((await f.call()).next, 'monitor');
  return {run, request};
}

test('rehearses lost create, upload and publish responses on the same draft through the Release workflow', async t => {
  const f = await publicationFixture(t);
  await f.put('staged.txt', 'staged edit\n');
  f.git('add', 'staged.txt');
  await f.put('staged.txt', 'unstaged edit\n');
  await f.put('unknown.txt', 'untracked edit\n');
  const localWork = () => [f.git('status', '--porcelain'), f.git('diff', '--cached', '--binary'),
    f.git('diff', '--binary')];
  const before = localWork();
  const inputs = f.releaseDigests();
  const {run: push, runner} = await start(f);
  assert.equal((await f.call()).next, 'monitor');
  await runner.publish(push);
  await runner.verify(push);
  f.releases.pagination(100);
  f.releases.interrupt('create');
  await assert.rejects(runner.release(push), /fetch failed/);
  const draft = f.releases.releases.get(30)!;
  const marker = draft.body;
  assert.equal(draft.draft, true);
  assert.equal(draft.assets.length, 0);
  assert.equal((await fetch(f.endpoint + '/repos/' + f.repository + '/releases/tags/' + f.tag)).status, 404);
  assert.equal((await f.call()).next, 'monitor');
  assert.equal(f.dispatchCalls.length, 0);

  f.failRelease(push);
  const initial = await f.call();
  assert.deepStrictEqual(initial.draft, {id: 30, origin: {run: push.id, attempt: 1}, asset: null});
  assert.deepStrictEqual(initial.effects, ['upload the approved qualification.md to draft 30', 'publish GitHub Release draft 30']);
  for (const pair of [[initial.effectsId, ''], ['', initial.triggerId], ['да', 'да']]) {
    await assert.rejects(f.call('dispatch', pair), /Explicit authorization/);
  }
  assert.equal(f.dispatchCalls.length, 0);
  const retryOffer = await f.call('dispatch', decisions(initial));
  assert.notEqual(retryOffer.attemptId, initial.attemptId);
  assert.equal(retryOffer.priorRefusal.attemptId, initial.attemptId);
  await assert.rejects(f.call('dispatch', [retryOffer.effectsId, initial.triggerId]), /Explicit authorization/);

  f.releases.releases.delete(30);
  f.releases.releases.set(99, {...draft, id: 99});
  await assert.rejects(f.call('dispatch', decisions(retryOffer)), /changed identity/);
  f.releases.releases.delete(99);
  f.releases.releases.set(30, draft);
  const upload = await dispatch(f, retryOffer);
  f.setRegistry(false);
  // A contradictory request flag still cannot enable npm publication in draft recovery.
  await assert.rejects(runner.publish(upload.run, {ref: upload.request.ref,
    inputs: {...upload.request.inputs, 'publish-if-missing': true}}), /requires the already published approved archive/);
  await assert.rejects(runner.release(upload.run, upload.request), /approved npm version is missing/);
  f.setRegistry(true);
  f.releases.releases.delete(30);
  await assert.rejects(runner.release(upload.run, upload.request), /authorized GitHub Release draft disappeared/);
  f.releases.releases.set(30, draft);
  await runner.publish(upload.run, upload.request);
  f.releases.interrupt('upload');
  await assert.rejects(runner.release(upload.run, upload.request), /fetch failed/);
  assert.equal(draft.body, marker);
  assert.equal(draft.draft, true);
  assert.equal(draft.assets.length, 1);
  assert.deepStrictEqual(f.releases.downloads.get(31), f.report);
  f.failRelease(upload.run);

  const publishOffer = await f.call();
  assert.deepStrictEqual(publishOffer.draft, {...initial.draft, asset: 31});
  assert.deepStrictEqual(publishOffer.effects, ['publish GitHub Release draft 30']);
  await assert.rejects(f.call('dispatch', decisions(retryOffer)), /Explicit authorization/);
  const publish = await dispatch(f, publishOffer);
  f.afterNpmDownload(() => {
    f.releases.releases.delete(draft.id);
    f.releases.releases.set(99, {...draft, id: 99});
  });
  await assert.rejects(runner.release(publish.run, publish.request), /authorized draft or report state changed/);
  assert.equal(f.releases.releases.get(99)?.draft, true);
  f.releases.releases.delete(99);
  f.releases.releases.set(draft.id, draft);

  f.releases.interrupt('publish');
  await assert.rejects(runner.release(publish.run, publish.request), /fetch failed/);
  assert.equal(draft.draft, false);
  assert.equal(draft.body, f.notes);
  f.failRelease(publish.run);
  f.omitPackageCheck(publish.run, true);
  await assert.rejects(f.call(), /lacks verified installed checks/);
  f.omitPackageCheck(publish.run, false);
  const published = await f.call();
  assert.equal(published.next, 'verify-install');
  assert.deepStrictEqual(published.release, {id: 30, asset: 31, reportSha256: sha256Bytes(f.report)});
  assert.equal((await f.call('verify-install')).next, 'complete');
  assert.equal((await f.call()).next, 'complete');
  assert.match((await runner.release(publish.run, publish.request)).stdout, /already exists/);
  await assert.rejects(f.call('dispatch', decisions(publishOffer)), /Release and isolated installation verified/);
  assert.deepStrictEqual(f.npmWrites, [syntheticArchive]);
  assert.deepStrictEqual(f.releases.writes, [
    {action: 'create', release: 30}, {action: 'upload', release: 30, asset: 31}, {action: 'publish', release: 30},
  ]);
  assert.equal(f.releases.releases.size, 1);
  assert.equal(f.dispatchCalls.length, 3);
  assert.equal(new Set(f.dispatchCalls.map(({inputs}) => inputs.request)).size, 3);
  assert.equal(f.pushWrites().length, 1);
  assert.deepStrictEqual(f.releaseDigests(), inputs);
  assert.deepStrictEqual(localWork(), before);
  assert.equal(await f.read('unknown.txt'), 'untracked edit\n');
});

test('both observers reject ambiguous release evidence and the workflow rechecks before writing', async t => {
  const f = await publicationFixture(t);
  const {run, runner} = await start(f);
  f.setRegistry(true);
  f.releases.interrupt('create');
  await assert.rejects(runner.release(run), /fetch failed/);
  const draft = f.releases.releases.get(30)!;
  const body = draft.body;
  f.failRelease(run);
  const offer = await f.call();
  f.omitPackageCheck(run, true);
  await assert.rejects(f.call('dispatch', decisions(offer)), new RegExp('run ' + run.id + ' attempt 1.*Verify installed'));
  assert.equal(f.dispatchCalls.length, 0);
  f.omitPackageCheck(run, false);
  const {run: retry, request} = await dispatch(f, offer);
  f.failRelease(retry);
  const recheck = async (reason: RegExp) => {
    await assert.rejects(f.call(), reason);
    await assert.rejects(runner.release(retry, request), reason);
    assert.deepStrictEqual(f.releases.writes, [{action: 'create', release: 30}]);
  };

  f.releases.pagination(100, true);
  await recheck(/Incomplete GitHub results/);
  f.releases.pagination(100);
  f.releases.access(false);
  await recheck(/access to GitHub Release drafts/);
  f.releases.access(true);
  f.releases.releases.set(99, {...draft, id: 99});
  await recheck(/Multiple GitHub releases/);
  f.releases.releases.delete(99);
  draft.body = f.notes;
  await recheck(/draft provenance/);
  draft.body = body;
  draft.author = {login: 'other', type: 'User'};
  await recheck(/draft provenance/);
  draft.author = f.releases.author;

  const github = githubApi(f.repository, 'synthetic');
  const origin = {run: run.id, attempt: 1};
  const handoff = {tag: f.tag, object: f.object, source: f.source, candidate: runner.outputs['candidate-commit'],
    integrity: runner.outputs.integrity, notes: f.notes, reportSha256: sha256Bytes(f.report)};
  for (const field of ['object', 'source', 'candidate'] as const) {
    draft.body = draftBody(github, {...handoff, [field]: 'c'.repeat(40)}, origin);
    await recheck(/draft provenance/);
  }
  draft.body = draftBody(githubApi('other/repository', 'synthetic'), handoff, origin);
  await recheck(/draft provenance/);
  for (const foreign of [{run: 999, attempt: 1}, {run: run.id, attempt: 2}]) {
    draft.body = draftBody(github, handoff, foreign);
    await assert.rejects(f.call(), /draft origin is not a verified authorized Release attempt/);
    await assert.rejects(runner.release(retry, request), /authorized draft or report state changed/);
  }
  draft.body = body;
  draft.prerelease = true;
  await recheck(/Release identity differs/);
  draft.prerelease = false;
  draft.name = 'different title';
  await recheck(/Release identity differs/);
  draft.name = f.tag;
  draft.body = body.replace(f.notes, 'different notes');
  await recheck(/draft provenance/);
  draft.body = body;

  const report = {id: 31, name: 'qualification.md', state: 'uploaded'};
  for (const assets of [[{...report, state: 'starter'}], [report, {...report, id: 32}],
    [{...report, name: 'unexpected.md'}]]) {
    draft.assets = assets;
    await recheck(/exactly one completed qualification.md/);
    assert.deepStrictEqual(draft.assets, assets);
  }
  draft.assets = [report];
  f.releases.downloads.set(31, Buffer.from('different report'));
  await recheck(/report differs/);
  f.releases.downloads.set(31, f.report);
  f.releases.unavailableReport(true);
  await recheck(/Cannot retrieve the GitHub report/);
  f.releases.unavailableReport(false);
  const newOffer = await f.call();
  assert.equal(newOffer.draft.asset, 31);
  assert.notEqual(newOffer.effectsId, offer.effectsId);
  await assert.rejects(f.call('dispatch', decisions(offer)), /Explicit authorization/);
  await assert.rejects(runner.release(retry, request), /authorized draft or report state changed/);
  assert.equal(f.releases.writes.length, 1);
});

test('a registry change between upload and publication leaves the same approved draft in place', async t => {
  const f = await publicationFixture(t);
  const {run, runner} = await start(f);
  f.setRegistry(true);
  f.releases.interrupt('create');
  await assert.rejects(runner.release(run), /fetch failed/);
  f.failRelease(run);
  const {run: retry, request} = await dispatch(f, await f.call());
  const draft = f.releases.releases.get(30)!;
  f.setRegistryStatus(503);
  await assert.rejects(runner.release(retry, request), /registry returned HTTP 503/);
  f.setRegistry(true, undefined, 'sha512-' + 'A'.repeat(86) + '==');
  await assert.rejects(runner.release(retry, request), /Registry integrity differs/);
  f.setRegistry(true, Buffer.from('substituted archive'));
  await assert.rejects(runner.release(retry, request), /Downloaded registry archive differs/);
  assert.equal(f.releases.writes.length, 1);

  f.setRegistry(true);
  f.releases.afterWrite(write => {
    if (write.action === 'upload') f.setRegistry(false);
  });
  await assert.rejects(runner.release(retry, request), /approved npm version is missing/);
  assert.deepStrictEqual(f.releases.writes, [{action: 'create', release: 30}, {action: 'upload', release: 30, asset: 31}]);
  assert.equal(draft.draft, true);
  assert.deepStrictEqual(f.releases.downloads.get(31), f.report);
  f.failRelease(retry);
  await assert.rejects(f.call(), /exists without the verified npm archive/);
  f.setRegistry(true);
  assert.equal((await f.call()).draft.asset, 31);
  assert.equal(f.npmWrites.length, 0);
});

test('rechecks the creating attempt before each recovery write and resumes with fresh decisions', async t => {
  const f = await publicationFixture(t);
  const {run: origin, runner} = await start(f);
  await f.put('work.txt', 'local edit');
  const inputs = f.releaseDigests();
  await runner.publish(origin);
  await runner.verify(origin);
  f.releases.interrupt('create');
  await assert.rejects(runner.release(origin), /fetch failed/);
  f.failRelease(origin);
  const draft = f.releases.releases.get(30)!;
  const marker = draft.body;
  const label = 'run ' + origin.id + ' attempt 1.*';
  const failures: [string, JobEdit | null][] = [
    ['check job', rows => {rows[0].conclusion = 'failure';}],
    ['package job', rows => {rows[1].conclusion = 'failure';}],
    ['Verify installed', rows => {rows[1].steps.shift();}],
    ['Recheck the approved archive', rows => {rows[1].steps.pop();}],
    ['failure', rows => {rows[1].steps[0].conclusion = 'failure';}],
    ['skipped', rows => {rows[1].steps[1].conclusion = 'skipped';}],
    ['in_progress', rows => {rows[1].steps[1].status = 'in_progress';}],
    ['found 2', rows => {rows[1].steps.push(rows[1].steps[0]);}],
    ['Conflicting.*package', rows => {rows.push({...rows[1], id: 999});}],
    ['Conflicting.*package', rows => {rows[1].run_attempt++;}],
    ['Conflicting.*package', rows => {rows[1].run_id++;}],
    ['Conflicting.*package', rows => {rows[1].head_sha = 'f'.repeat(40);}],
    ['HTTP 503', null],
  ];
  const initial = await f.call();
  for (const [reason, edit] of failures.slice(0, 2)) {
    f.changeJobs(origin, edit);
    await assert.rejects(f.call('dispatch', decisions(initial)), new RegExp(label + reason));
  }
  assert.equal(f.dispatchCalls.length, 0);
  f.changeJobs(origin);
  const blocked = async (retry: Awaited<ReturnType<typeof dispatch>>) => {
    await runner.publish(retry.run, retry.request);
    await runner.verify(retry.run, retry.request);
    const before = f.releases.writes.length;
    for (const [reason, edit] of failures) {
      f.changeJobs(origin, edit);
      await assert.rejects(runner.release(retry.run, retry.request), new RegExp(label + reason));
      assert.equal(f.releases.writes.length, before);
      assert.equal(draft.draft, true);
      assert.equal(draft.body, marker);
    }
    f.changeJobs(origin);
  };

  const first = await dispatch(f, initial);
  await blocked(first);
  f.failRelease(first.run);
  const retryOffer = await f.call();
  await assert.rejects(f.call('dispatch', decisions(initial)), /Explicit authorization/);
  const upload = await dispatch(f, retryOffer);
  await runner.publish(upload.run, upload.request);
  await runner.verify(upload.run, upload.request);
  assert.equal(draft.assets.length, 0);
  f.releases.afterWrite(write => {
    if (write.action === 'upload') f.changeJobs(origin, rows => {rows[1].steps.pop();});
  });
  await assert.rejects(runner.release(upload.run, upload.request), new RegExp(label + 'Recheck the approved archive'));
  assert.equal(draft.draft, true);
  assert.equal(draft.body, marker);
  assert.deepEqual(draft.assets.map(asset => asset.id), [31]);
  assert.deepEqual(f.releases.downloads.get(31), f.report);
  f.failRelease(upload.run);
  await assert.rejects(f.call(), new RegExp(label + 'Recheck the approved archive'));
  f.changeJobs(origin);

  const remaining = await f.call();
  assert.deepEqual(remaining.effects, ['publish GitHub Release draft 30']);
  for (const pair of [decisions(retryOffer), [retryOffer.effectsId, remaining.triggerId], [remaining.effectsId, retryOffer.triggerId]]) {
    await assert.rejects(f.call('dispatch', pair), /Explicit authorization/);
  }
  assert.equal(f.dispatchCalls.length, 2);
  const publish = await dispatch(f, remaining);
  await blocked(publish);
  await runner.release(publish.run, publish.request);
  publish.run.status = 'completed';
  publish.run.conclusion = 'success';
  for (let i = 0; i < 2; i++) {
    const result = await f.call();
    assert.equal(result.next, 'verify-install');
    assert.deepEqual(result.release, {id: 30, asset: 31, reportSha256: sha256Bytes(f.report)});
  }
  assert.equal(draft.body, f.notes);
  assert.equal(draft.tag_name, f.tag);
  assert.equal(draft.draft, false);
  assert.deepEqual(f.releases.writes, [
    {action: 'create', release: 30}, {action: 'upload', release: 30, asset: 31}, {action: 'publish', release: 30},
  ]);
  assert.equal(new Set(f.dispatchCalls.map(call => call.inputs.request)).size, 3);
  await checkInstallationRecovery(f);
  assert.deepEqual(f.npmWrites, [syntheticArchive]);
  assert.deepEqual(f.releaseDigests(), inputs);
  assert.equal(await f.read('work.txt'), 'local edit');
});

test('a draft created by an earlier dispatch requires its original package checks', async t => {
  const f = await publicationFixture(t);
  const {run: push, runner} = await start(f);
  f.setRegistry(true);
  push.status = 'completed';
  push.conclusion = 'failure';
  const creator = await dispatch(f, await f.call());
  f.releases.interrupt('create');
  await assert.rejects(runner.release(creator.run, creator.request), /fetch failed/);
  f.failRelease(creator.run);
  const offer = await f.call();
  assert.equal(offer.draft.origin.run, creator.run.id);
  const retry = await dispatch(f, offer);
  const unrelated = f.addRun('workflow_dispatch', creator.request);
  unrelated.status = 'completed';
  unrelated.conclusion = 'success';
  f.omitPackageCheck(creator.run, true);
  await runner.publish(retry.run, retry.request);
  await runner.verify(retry.run, retry.request);
  await assert.rejects(runner.release(retry.run, retry.request),
    new RegExp('run ' + creator.run.id + ' attempt 1.*Verify installed'));
  assert.deepEqual(f.releases.writes, [{action: 'create', release: 30}]);
  f.omitPackageCheck(creator.run, false);
  f.releases.afterWrite(write => {
    if (write.action === 'upload') f.omitPackageCheck(creator.run, true);
  });
  await assert.rejects(runner.release(retry.run, retry.request),
    new RegExp('run ' + creator.run.id + ' attempt 1.*Verify installed'));
  assert.equal(f.releases.releases.get(30)?.draft, true);
  assert.deepEqual(f.releases.writes, [{action: 'create', release: 30}, {action: 'upload', release: 30, asset: 31}]);
  assert.deepEqual(f.npmWrites, []);
});
