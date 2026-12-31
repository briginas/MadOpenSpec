import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {appendFileSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {archiveIntegrity, githubApi, npmVersion, positiveId, releaseNotes, repo} from './release-evidence.ts';

const env = process.env;
const gh = githubApi(env.GH_TOKEN!);
const git = (...args: string[]) => execFileSync('git', args, {encoding: 'utf8'}).trim();
const source = git('rev-parse', 'HEAD');
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
const tag = 'v' + version;
const ref = 'refs/tags/' + tag;
assert.equal(env.GITHUB_REPOSITORY, repo);
assert.equal(env.GITHUB_EVENT_NAME, 'push');
assert.equal(env.GITHUB_REF, ref);
const object = git('rev-parse', '--verify', ref + '^{tag}');
assert.ok(env.GITHUB_SHA === source || env.GITHUB_SHA === object, 'Wrong event source.');
assert.equal(git('ls-remote', '--refs', 'origin', ref), object + '\t' + ref, 'Release tag moved.');
const [headers, message] = git('cat-file', 'tag', object).split('\n\n');
assert.ok(headers.startsWith('object ' + source + '\ntype commit\ntag ' + tag + '\n'), 'Unexpected tag target.');
const match = /^Draft-ID: (\d+)\nAsset-ID: (\d+)\nArchive-Integrity: (sha512-[A-Za-z0-9+/]{86}==)$/.exec(message);
assert.ok(match, 'Missing tag handoff.');
const draftId = Number(match[1]);
const assetId = Number(match[2]);
const integrity = match[3];
assert.ok(positiveId(draftId) && positiveId(assetId), 'Invalid release or asset ID.');
const notes = releaseNotes(readFileSync('CHANGELOG.md', 'utf8'), version);
const path = '/releases/' + draftId;
const release = await gh.json(path);
assert.ok(release.id === draftId && release.tag_name === tag && release.target_commitish === source &&
  typeof release.draft === 'boolean' && Array.isArray(release.assets), 'Unexpected release identity.');
const [asset] = release.assets;
const name = 'mad-openspec-' + version + '.tgz';
assert.ok(!release.assets.length || (release.assets.length === 1 && asset.id === assetId &&
  asset.state === 'uploaded' && asset.name === name), 'Unexpected draft assets.');
const attempt = Number(env.GITHUB_RUN_ATTEMPT);
assert.ok(positiveId(attempt), 'Missing Actions attempt.');

if (process.argv[2] === 'transfer') {
  const existing = await npmVersion(version);
  if (attempt === 1) {
    assert.equal(existing, undefined, 'npm target occupied.');
    assert.ok(release.draft && asset, 'Missing draft archive.');
    const bytes = await gh.asset(assetId);
    assert.equal(archiveIntegrity(bytes), integrity, 'Archive digest mismatch.');
    const manifest = JSON.parse(execFileSync('tar', ['-xzOf', '-', 'package/package.json'], {input: bytes, encoding: 'utf8'}));
    assert.ok(manifest.name === 'mad-openspec' && manifest.version === version, 'Archive version mismatch.');
    writeFileSync(join(env.RUNNER_TEMP!, 'package.tgz'), bytes, {flag: 'wx'});
  } else {
    // Even a 404 cannot authorize repeating an interrupted npm write.
    assert.ok(existing?.name === 'mad-openspec' && existing.version === version && existing.dist?.integrity === integrity,
      'Cannot reconcile prior npm publication. Refusing another write.');
  }
  appendFileSync(env.GITHUB_OUTPUT!, 'publish=' + (attempt === 1) + '\nintegrity=' + integrity + '\nobject=' + object + '\n');
} else if (process.argv[2] === 'finish') {
  assert.equal(object, env.TAG_OBJECT, 'The transferred tag changed.');
  if (release.draft) {
    if (asset) await gh.json('/releases/assets/' + assetId, 'DELETE');
    const result = await gh.json(path, 'PATCH', {draft: false, name: tag, body: notes});
    assert.ok(result.id === draftId && result.tag_name === tag && result.draft === false, 'GitHub publication failed.');
  } else {
    assert.ok(!asset && release.name === tag && release.body === notes, 'Unexpected published release.');
  }
} else throw Error('Expected transfer or finish.');
