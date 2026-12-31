import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {complete, follow, type Progress} from '../.agents/skills/mad-openspec-release/scripts/release-publication.ts';
import {api, repo, releaseNotes} from '../scripts/release-evidence.ts';

const wait = async () => {};
const version = '1.2.3';
const tag = 'v' + version;
const run = {id: 42, event: 'push', path: '.github/workflows/release.yml', head_sha: 'abc',
  head_branch: tag, repository: {full_name: repo}, status: 'completed', conclusion: 'success'};
const state = (): Progress => ({stage: 'publication', writes: [], tagObject: 'def'});
const asset = async (): Promise<never> => {throw Error('Unexpected archive request');};

test('only the matching push can start observation, with bounded startup and completion', async () => {
  const unrelated = [{...run, head_branch: 'wrong'}, {...run, head_sha: 'another'}, {...run, event: 'workflow_dispatch'},
    {...run, path: '.github/workflows/ci.yml'}, {...run, repository: {full_name: 'someone/fork'}}];
  let calls = 0;
  const absent = async () => {calls++; return {workflow_runs: unrelated};};
  await assert.rejects(follow({json: absent, asset}, version, 'abc', state(), wait, 2), /Timed out.*startup/);
  assert.equal(calls, 2);
  const started = {...run, status: 'queued', conclusion: null};
  const json = async (path: string) => path === '/actions/runs/42' ? started : {workflow_runs: [started]};
  await assert.rejects(follow({json, asset}, version, 'abc', state(), wait, 2), /Timed out.*42/);
  const progress = state();
  await follow({asset, json: async path => path === '/actions/runs/42' ? run : {workflow_runs: [...unrelated, started]}},
    version, 'abc', progress, wait, 2);
  assert.equal(progress.run, run.id);
  await assert.rejects(follow({asset, json: async () => ({workflow_runs: [run, {...run, id: 43}]})},
    version, 'abc', state(), wait, 2), /Ambiguous/);
});

test('completion reads only public version metadata and the public tag, with bounded visibility', async t => {
  const npm = 'https://registry.npmjs.org/mad-openspec/' + version;
  const github = api + '/releases/tags/' + tag;
  const published = {draft: false, prerelease: false, tag_name: tag};
  const pkg = {name: 'mad-openspec', version};
  const reads: string[] = [];
  let record: unknown = published;
  let metadata: unknown = pkg;
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.ok([npm, github].includes(url));
    assert.equal(new Headers(options.headers).has('authorization'), false);
    assert.ok(!options.method || options.method === 'GET');
    reads.push(url);
    const value = url === npm ? metadata : record;
    return value ? Response.json(value) : new Response(null, {status: 404});
  });
  for (record of [undefined, {...published, draft: true}, {...published, tag_name: 'v1.2.4'}, {...published, prerelease: true}])
    await assert.rejects(complete(version, wait, 2), /missing public GitHub Release/);
  record = published;
  for (metadata of [undefined, {...pkg, version: '1.2.4'}, {...pkg, name: 'another'}])
    await assert.rejects(complete(version, wait, 2), /missing npm version/);
  metadata = undefined;
  reads.length = 0;
  const links = await complete(version, async () => {metadata = pkg;}, 2);
  assert.deepEqual(reads, [npm, github, npm]);
  assert.ok(links.github.endsWith(tag) && links.npm.endsWith(version));
});

test('release instructions are scoped to one invocation and tagged notes exclude other releases', () => {
  const skill = readFileSync(new URL('../.agents/skills/mad-openspec-release/SKILL.md', import.meta.url), 'utf8');
  assert.equal(skill.match(/^## \d\./gm)?.length, 4);
  assert.doesNotMatch(skill, /request_user_input_async|\?|qualification\.md|approval\.json|consumer review|wait for .*reply/i);
  const changelog = '## [1.2.3] · date\n\nNew release\n\n~~~\n## Example\n~~~\n\n## [1.2.2]\nOld release';
  assert.equal(releaseNotes(changelog, version), 'New release\n\n~~~\n## Example\n~~~');
  assert.throws(() => releaseNotes(changelog + '\n## [1.2.3]\nDuplicate', version), /one changelog/);
});
