import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {draftBody, observeRelease, positiveId} from './release-draft.ts';
import type {Draft, ReleaseHandoff} from './release-draft.ts';
import {githubApi, publishedArchive, publicRegistry, releaseNotes, sha256Bytes} from './release-evidence.ts';
import {verifyDraftOrigin} from './release-jobs.ts';
import {verifyArchive} from './release-candidate.ts';

const objectId = /^[a-f0-9]{40}$/;
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const git = (...args: string[]) => execFileSync('git', args, {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000,
}).trimEnd();

function verifyRefs(handoff: ReleaseHandoff, main?: string) {
  const tagRef = 'refs/tags/' + handoff.tag;
  const peelRef = tagRef + '^{}';
  const candidateRef = 'refs/heads/release-candidates/' + handoff.tag;
  const expected = [[tagRef, handoff.object], [peelRef, handoff.source], [candidateRef, handoff.candidate]];
  if (main) expected.push(['refs/heads/main', main]);
  const refs = git('ls-remote', 'origin', ...expected.map(([ref]) => ref)).split('\n').map(line => line.split('\t'));
  assert.equal(refs.length, expected.length, 'The approved origin refs are missing or ambiguous.');
  const observed = new Map(refs.map(([object, ref]) => [ref, object]));
  for (const [ref, object] of expected) {
    assert.equal(observed.get(ref), object, 'The approved origin ref changed: ' + ref);
  }
  assert.equal(git('rev-parse', 'HEAD'), handoff.source, 'Release checkout differs from the tagged source.');
}

function recoveryInput(value = ''): Draft | undefined {
  if (!value) return;
  const draft: Draft = JSON.parse(value);
  assert.ok(positiveId(draft?.id) && positiveId(draft.origin?.run) && draft.origin?.attempt === 1 &&
    (draft.asset === null || positiveId(draft.asset)), 'Invalid draft recovery input.');
  return draft;
}

async function completeRelease(directory: string, env: NodeJS.ProcessEnv) {
  const {VERSION: version = '', RELEASE_TAG: tag = '', TAG_OBJECT: object = '', SOURCE: source = '',
    CANDIDATE_COMMIT: candidate = '', INTEGRITY: integrity = '', REPORT_SHA256: reportSha256 = '',
    NOTES_SHA256: notesSha256 = '', EXPECTED_MAIN: main, GITHUB_REPOSITORY: repo = '', GH_TOKEN: token = ''} = env;
  assert.match(version, versionPattern);
  assert.equal(tag, 'v' + version);
  assert.ok([object, source, candidate].every(value => objectId.test(value)));
  const origin = {run: Number(env.GITHUB_RUN_ID), attempt: Number(env.GITHUB_RUN_ATTEMPT)};
  assert.ok(positiveId(origin.run) && origin.attempt === 1, 'Release writes require a new workflow run.');
  const recovery = recoveryInput(env.DRAFT_RECOVERY);
  if (recovery) {
    assert.ok(env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.GITHUB_REF === 'refs/heads/main' &&
      main && env.PUBLISH_IF_MISSING === 'false', 'Draft recovery requires release-only dispatch from pinned main.');
    assert.notEqual(origin.run, recovery.origin.run, 'Draft recovery requires a separate workflow dispatch.');
  }
  if (main) {
    assert.match(main, objectId);
    assert.equal(env.GITHUB_SHA, main, 'Workflow run differs from the approved dispatch source.');
  }

  const archive = readFileSync(join(directory, 'mad-openspec-' + version + '.tgz'));
  verifyArchive(archive, integrity);
  const report = readFileSync(join(directory, 'qualification.md'));
  assert.equal(sha256Bytes(report), reportSha256, 'Qualification report differs from the approved handoff.');
  const notesFile = readFileSync(join(directory, 'release-notes.md'));
  assert.equal(sha256Bytes(notesFile), notesSha256, 'Notes file differs from the checked handoff.');
  const notes = releaseNotes(git('show', source + ':CHANGELOG.md'), version);
  assert.ok(notesFile.equals(Buffer.from(notes + '\n')), 'Release notes differ from the tagged changelog.');

  const github = githubApi(repo, token);
  const evidence = {tag, object, source, candidate, integrity, notes, reportSha256};
  const inspect = async () => {
    assert.ok(await publishedArchive(publicRegistry, version, archive), 'The approved npm version is missing.');
    const state = await observeRelease(github, evidence);
    verifyRefs(evidence, main);
    if (recovery) await verifyDraftOrigin(github, evidence, recovery.origin);
    return state;
  };
  const existing = await inspect();
  if (existing.kind === 'published') {
    if (recovery) {
      assert.equal(existing.release.id, recovery.id, 'The published release differs from the authorized draft ID.');
      if (recovery.asset !== null) assert.equal(existing.release.asset, recovery.asset, 'The published report ID changed.');
    }
    console.log('The approved GitHub Release already exists.');
    return;
  }

  let target: Draft;
  if (recovery) {
    assert.ok(existing.kind === 'draft', 'The authorized GitHub Release draft disappeared.');
    assert.deepStrictEqual(existing.draft, recovery, 'The authorized draft or report state changed.');
    target = recovery;
  } else {
    assert.equal(existing.kind, 'absent', 'An existing GitHub draft requires a separate authorized recovery.');
    const created = await github.releaseWrite('POST', null, {tag_name: tag, target_commitish: source, name: tag,
      draft: true, prerelease: false, body: draftBody(github, evidence, origin)});
    assert.ok(positiveId(created?.id) && created.draft === true, 'GitHub draft creation response is uncertain.');
    target = {id: created.id, origin, asset: null};
  }

  if (target.asset === null) {
    const current = recovery ? existing : await inspect();
    assert.ok(current.kind === 'draft', 'The GitHub Release draft disappeared before report upload.');
    assert.deepStrictEqual(current.draft, target, 'The draft or report state changed before upload.');
    const uploaded = await github.uploadReport(target.id, report);
    assert.ok(positiveId(uploaded?.id) && uploaded.name === 'qualification.md' && uploaded.state === 'uploaded',
      'GitHub report upload response is uncertain.');
    target = {...target, asset: uploaded.id};
  }

  const ready = await inspect();
  assert.ok(ready.kind === 'draft', 'The GitHub Release draft is unavailable before publication.');
  assert.deepStrictEqual(ready.draft, target, 'The draft or report state changed before publication.');
  await github.releaseWrite('PATCH', target.id, {draft: false, body: notes});
  const published = await inspect();
  assert.ok(published.kind === 'published' && published.release.id === target.id && published.release.asset === target.asset,
    'GitHub Release publication is unverified.');
  console.log('The approved GitHub Release is published as ID ' + target.id + '.');
}

await completeRelease(process.argv[2], process.env);
