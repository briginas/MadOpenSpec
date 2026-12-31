import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {api, archiveIntegrity, npmVersion, positiveId, publicJson, repo, sha256Bytes,
  type Github} from '../../../../scripts/release-evidence.ts';
import {git, head} from './release-preparation-git.ts';

export type Progress = {
  stage: 'preparation' | 'validation' | 'publication' | 'completion';
  version?: string;
  source?: string;
  draft?: number;
  asset?: number;
  tagObject?: string;
  run?: number;
  pending?: string;
  writes: string[];
};

export function checkOrigin() {
  const allowed = ['https://github.com/' + repo, 'git@github.com:' + repo, 'ssh://git@github.com/' + repo];
  for (const flags of [[], ['--push']]) {
    const url = git(['remote', 'get-url', ...flags, '--all', 'origin']).stdout.trim().replace(/\.git$/, '');
    assert.ok(allowed.includes(url), 'Expected only the MadOpenSpec GitHub origin.');
  }
}

async function vacant(gh: Github, tag: string) {
  for (let page = 1; page <= 10; page++) {
    const releases = await gh.json('/releases?per_page=100&page=' + page);
    assert.ok(Array.isArray(releases), 'Cannot verify GitHub release inventory.');
    for (const release of releases) {
      assert.ok(typeof release.tag_name === 'string', 'Missing GitHub tag.');
      assert.ok(![tag, tag.slice(1)].includes(release.tag_name), 'Existing release or draft for ' + tag);
    }
    if (releases.length < 100) return;
  }
  throw Error('Incomplete GitHub release inventory.');
}

export async function preflight(gh: Github, branch: string, base: string, version: string) {
  checkOrigin();
  const remote = git(['ls-remote', '--refs', 'origin', branch]).stdout.trim().split('\t')[0];
  if (remote && git(['merge-base', '--is-ancestor', remote, base], undefined, {allowed: [0, 1]}).status)
    throw Error('Origin branch has diverged.');
  const metadata = await gh.json('');
  assert.ok(metadata?.full_name === repo && metadata.private === false && metadata.permissions?.push === true,
    'Public release repository with push access required to see drafts.');
  await vacant(gh, 'v' + version);
}

export async function publish(gh: Github, branch: string, source: string, version: string, archive: Buffer, state: Progress) {
  const tag = 'v' + version;
  const ref = 'refs/tags/' + tag;
  const name = 'mad-openspec-' + version + '.tgz';
  function checkSource() {
    checkOrigin();
    const current = head();
    assert.ok(current.base === source && current.branch === branch, 'Release source changed.');
    assert.equal(git(['ls-remote', '--refs', 'origin', ref]).stdout, '', 'Remote tag already exists.');
  }
  function push(object: string, destination: string) {
    state.pending = 'push ' + destination;
    git(['push', '--no-follow-tags', '--recurse-submodules=no', 'origin', object + ':' + destination]);
    state.writes.push(destination);
    delete state.pending;
  }
  checkSource();
  push(source, branch);
  await vacant(gh, tag);
  state.pending = 'create draft';
  const draft = await gh.json('/releases', 'POST', {tag_name: tag, target_commitish: source, name: tag, draft: true});
  assert.ok(positiveId(draft.id), 'Missing draft ID.');
  state.draft = draft.id;
  state.writes.push('draft');
  assert.ok(draft.draft === true && draft.tag_name === tag && draft.target_commitish === source, 'Unexpected draft.');
  state.pending = 'upload archive';
  const asset = await gh.json('/releases/' + draft.id + '/assets?name=' + name, 'POST', archive);
  assert.ok(positiveId(asset.id) && asset.name === name && asset.state === 'uploaded' &&
    asset.size === archive.length && asset.digest === 'sha256:' + sha256Bytes(archive), 'Archive upload mismatch.');
  state.asset = asset.id;
  state.writes.push('archive');
  delete state.pending;
  checkSource();
  const message = 'Draft-ID: ' + draft.id + '\nAsset-ID: ' + asset.id + '\nArchive-Integrity: ' + archiveIntegrity(archive);
  git(['tag', '--no-sign', '-a', tag, source, '-m', message]);
  state.tagObject = git(['rev-parse', '--verify', ref + '^{tag}']).stdout.trim();
  state.writes.push('local ' + tag);
  push(state.tagObject, ref);
}

type Run = {
  id: number; path: string; event: string; head_branch: string; head_sha: string;
  status: string; conclusion: string | null; repository: {full_name: string};
};
type Job = {name: string; conclusion: string; steps?: {name: string; conclusion: string}[]};

export async function follow(gh: Github, version: string, source: string, state: Progress,
  wait = () => delay(10_000), attempts = 120) {
  const tag = 'v' + version;
  const endpoint = '/actions/workflows/release.yml/runs?event=push&branch=' + tag;
  for (let i = 0; i < attempts; i++) {
    if (i) await wait();
    const rows: Run[] = state.run ? [await gh.json('/actions/runs/' + state.run)] :
      (await gh.json(endpoint)).workflow_runs;
    const matches = rows.filter(run => run.event === 'push' && run.head_branch === tag &&
      run.path === '.github/workflows/release.yml' && run.repository?.full_name === repo &&
      (run.head_sha === source || run.head_sha === state.tagObject));
    if (!matches.length && !state.run) continue;
    assert.ok(matches.length === 1 && positiveId(matches[0].id) && (!state.run || matches[0].id === state.run),
      'Ambiguous or changed Release run.');
    const [run] = matches;
    state.run = run.id;
    if (run.status !== 'completed') continue;
    if (run.conclusion !== 'success') {
      const jobs: Job[] = (await gh.json('/actions/runs/' + run.id + '/jobs')).jobs;
      if (jobs.some(job => job.name === 'publish' && job.conclusion === 'success')) state.writes.push('npm');
      const failed = jobs.find(job => !['success', 'skipped'].includes(job.conclusion));
      const step = failed?.steps?.find(step => !['success', 'skipped'].includes(step.conclusion));
      throw Error('Release run ' + run.id + ' ' + run.conclusion + ' at ' + (step?.name ?? failed?.name ?? tag));
    }
    state.writes.push('npm', 'GitHub Release');
    return;
  }
  throw Error('Timed out waiting for Release run ' + (state.run ?? 'startup') + ' for ' + tag);
}

export async function complete(version: string, wait = () => delay(10_000), attempts = 30) {
  const tag = 'v' + version;
  const missing = new Set(['npm version', 'public GitHub Release']);
  for (let i = 0; i < attempts; i++) {
    if (i) await wait();
    if (missing.has('npm version')) {
      const npm = await npmVersion(version);
      if (npm?.name === 'mad-openspec' && npm.version === version) missing.delete('npm version');
    }
    if (missing.has('public GitHub Release')) {
      const release = await publicJson(api + '/releases/tags/' + tag);
      if (release?.tag_name === tag && release.draft === false && release.prerelease === false)
        missing.delete('public GitHub Release');
    }
    if (!missing.size) return {
      npm: 'https://www.npmjs.com/package/mad-openspec/v/' + version,
      github: 'https://github.com/' + repo + '/releases/tag/' + tag,
    };
  }
  throw Error('Incomplete publication for ' + tag + ': missing ' + [...missing].join(' and '));
}
