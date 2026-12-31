import {blob, git, head} from './release-preparation-git.ts';

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const tagPrefix = 'refs/tags/';
const candidatePrefix = 'refs/heads/release-candidates/';
type StableTag = {tag: string; version: string; commit: string; object: string};

function parts(version: string) {
  const numbers = version.split('.').map(Number);
  if (!stable.test(version) || numbers.some(component => !Number.isSafeInteger(component)))
    throw Error(`Invalid stable version: ${version}.`);
  return numbers;
}

function compare(a: string, b: string) {
  const right = parts(b);
  for (const [i, component] of parts(a).entries()) {
    if (component !== right[i]) return component > right[i] ? 1 : -1;
  }
  return 0;
}

function resolveVersion(previous: string, choice: string) {
  const bump = ['major', 'minor', 'patch'].indexOf(choice);
  if (bump === -1) return choice;
  return parts(previous).map((part, i) => i === bump ? part + 1 : i > bump ? 0 : part).join('.');
}

function refs(output: string, reverse = false) {
  return new Map(output.trim().split('\n').filter(Boolean).map(line => {
    const [first, second] = line.split('\t');
    return reverse ? [second, first] : [first, second];
  }));
}

async function publishedVersions() {
  const response = await fetch('https://registry.npmjs.org/mad-openspec', {
    redirect: 'error', headers: {Accept: 'application/vnd.npm.install-v1+json', 'Cache-Control': 'no-cache'},
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw Error(`Could not verify published npm versions (HTTP ${response.status}).`);
  const info = await response.json();
  if (info?.name !== 'mad-openspec' || !info.versions || typeof info.versions !== 'object' ||
      Array.isArray(info.versions) || !Object.keys(info.versions).length)
    throw Error('Could not verify the npm version inventory.');
  return new Set(Object.keys(info.versions));
}

export function suggestedBump(messages: string) {
  if (/^(?:[a-z]+(?:\([^)]+\))?!:|BREAKING[ -]CHANGE:)/im.test(messages)) return 'major';
  return /^feat(?:\([^)]+\))?:/im.test(messages) ? 'minor' : 'patch';
}

export async function inspect(choice?: string, source = head()) {
  if (choice !== undefined && !['major', 'minor', 'patch'].includes(choice)) parts(choice);
  const local = refs(git(['for-each-ref', '--format=%(refname)%09%(objectname)', tagPrefix, candidatePrefix]).stdout);
  const remote = refs(git(['ls-remote', 'origin', 'refs/tags/*', 'refs/heads/release-candidates/*']).stdout, true);
  const names = new Set([...local.keys(), ...remote.keys()]);
  const reachable = new Set(git(['rev-list', source.base]).stdout.trim().split('\n'));
  const tags: StableTag[] = [];
  for (const name of names) {
    if (!name.startsWith(tagPrefix + 'v')) continue;
    const tag = name.slice(tagPrefix.length);
    const version = tag.slice(1);
    if (!stable.test(version)) continue;
    const here = local.get(name);
    const there = remote.get(name);
    if (here && there && here !== there) throw Error(`Conflicting local and origin tag: ${tag}.`);
    const commit = here
      ? git(['rev-parse', '--verify', `${name}^{commit}`]).stdout.trim()
      : remote.get(`${name}^{}`) ?? there!;
    if (reachable.has(commit)) tags.push({tag, version, commit, object: here ?? there!});
  }
  const last = tags.filter(tag => !tags.some(other => other.commit !== tag.commit &&
    git(['merge-base', '--is-ancestor', tag.commit, other.commit], undefined, {allowed: [0, 1]}).status === 0));
  if (last.length !== 1) throw Error(`Ambiguous stable baseline: ${last.map(tag => tag.tag).join(', ') || 'no reachable stable tag'}.`);
  const baseline = last[0];
  const range = baseline.commit + '..' + source.base;
  if (!git(['diff-tree', '--no-commit-id', '-r', '--name-only', baseline.commit, source.base]).stdout)
    throw Error('No release changes since ' + baseline.tag + '.');
  const suggested = suggestedBump(git(['log', '--no-notes', '--format=%B', range]).stdout);
  const published = await publishedVersions();
  if (remote.get(tagPrefix + baseline.tag) !== baseline.object || !published.has(baseline.version))
    throw Error(`The reachable stable tag ${baseline.tag} lacks matching public release evidence.`);
  for (const commit of [baseline.commit, source.base]) {
    const manifest = JSON.parse(blob(commit, 'package.json'));
    if (manifest.name !== 'mad-openspec' || manifest.version !== baseline.version)
      throw Error(`Package metadata at ${commit} conflicts with baseline ${baseline.tag}.`);
  }

  const occupied = (version: string) => published.has(version) ||
    names.has(tagPrefix + 'v' + version) || names.has(candidatePrefix + 'v' + version) ||
    names.has(tagPrefix + version);
  const choices = Object.fromEntries(['patch', 'minor', 'major'].map(bump => {
    const version = resolveVersion(baseline.version, bump);
    return [bump, {version, occupied: occupied(version)}];
  }));
  const version = choice === undefined ? undefined : resolveVersion(baseline.version, choice);
  if (version !== undefined) {
    if (compare(version, baseline.version) <= 0) throw Error(`Target ${version} must be newer than ${baseline.version}.`);
    if (occupied(version)) throw Error(`Target ${version} is already released or has a conflicting ref.`);
  }
  return {
    ...source, baseline, range, suggested, version, choices,
    commits: git(['log', '--no-color', '--no-notes', '--format=%H%n%s%n%b', '--name-status', range]).stdout,
    uncommitted: git(['status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none']).stdout,
  };
}
