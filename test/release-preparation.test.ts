import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cliVersion as original} from '../src/version.ts';
import {releaseCheckout as fixture} from './helpers/release-checkout.ts';

const [major, minor, patch] = original.split('.').map(Number);
const patchVersion = [major, minor, patch + 1].join('.');
const minorVersion = [major, minor + 1, 0].join('.');
const majorVersion = [major + 1, 0, 0].join('.');
const explicitVersion = [major + 1, 2, 3].join('.');

test('discovery separates the committed range, local work, version choices and occupied targets', async t => {
  const f = await fixture(t);
  await f.put('staged.txt', 'staged change\n');
  f.git('add', 'staged.txt');
  await f.put('work.txt', 'unstaged change\n');
  await f.put('new.txt', 'untracked change\n');
  f.git('tag', 'v' + majorVersion + '-rc.1');
  const initial = f.git('status', '--porcelain');
  const head = f.git('rev-parse', 'HEAD');
  const discovered = await f.call('inspect');
  assert.equal(discovered.baseline.tag, 'v' + original);
  assert.equal(discovered.range, f.git('rev-parse', 'v' + original + '^{commit}') + '..' + head);
  assert.match(discovered.commits, /fix: repair workflow after task completion/);
  assert.doesNotMatch(discovered.commits, /staged.txt|work.txt|new.txt/);
  assert.equal(discovered.uncommitted.trimEnd(), initial);
  for (const [choice, version] of [['patch', patchVersion], ['minor', minorVersion], ['major', majorVersion], [explicitVersion, explicitVersion]])
    assert.equal((await f.call('inspect', choice)).version, version);

  f.published.add(explicitVersion);
  await assert.rejects(f.call('inspect', explicitVersion), /already released or has a conflicting ref/);
  const remote = '--git-dir=' + f.remote;
  const tree = f.git(remote, 'rev-parse', 'main^{tree}');
  const unrelated = f.git(remote, '-c', 'user.name=Remote Fixture', '-c', 'user.email=remote@example.invalid',
    'commit-tree', tree, '-m', 'Another release branch');
  f.git(remote, 'tag', 'v' + minorVersion, unrelated);
  await assert.rejects(f.call('inspect', 'minor'), /already released or has a conflicting ref/);
  f.git('branch', 'release-candidates/v' + majorVersion);
  await assert.rejects(f.call('inspect', 'major'), /already released or has a conflicting ref/);
  for (const target of [patchVersion + '-rc.1', patchVersion + '+qualify', '0' + patchVersion,
    'v' + patchVersion, '9007199254740992.0.0'])
    await assert.rejects(f.call('inspect', target), /Invalid stable version/);
  await assert.rejects(f.call('inspect', original), /must be newer/);
  f.git('tag', 'v' + patchVersion, 'v' + original + '^{commit}');
  await assert.rejects(f.call('inspect'), /Ambiguous stable baseline/);
  assert.equal(f.git('status', '--porcelain'), initial);
  assert.equal(f.git('rev-parse', 'HEAD'), head);
});

test('automatic selection uses the largest committed impact and honors overrides', async t => {
  const f = await fixture(t);
  assert.equal((await f.call('inspect')).suggested, 'patch');
  for (const [message, bump] of [['feat(cli): add an option', 'minor'], ['fix: repair option', 'minor'],
    ['feat!: change the API', 'major']]) {
    await f.put('work.txt', message);
    f.git('commit', '-qam', message);
    assert.equal((await f.call('inspect')).suggested, bump);
  }
  assert.equal((await f.call('inspect', 'patch')).version, patchVersion);
  f.git('reset', '--hard', 'v' + original);
  await assert.rejects(f.call('inspect'), /No release changes/);
});

test('overlap, invalid notes and occupied drafts stop before release edits', async t => {
  let draft = false;
  const f = await fixture(t, [], (request, response) => {
    if (!draft || !request.url?.includes('/releases?')) return false;
    response.end(JSON.stringify([{tag_name: 'v' + patchVersion, draft}]));
    return true;
  });
  const base = f.git('rev-parse', 'HEAD');
  await assert.rejects(f.release('patch', {}, '## Bad notes'), /English changes/);
  const before = await f.read('CHANGELOG.md');
  await f.put('CHANGELOG.md', before + 'local\n');
  await assert.rejects(f.release(), /Overlapping working tree/);
  f.git('add', 'CHANGELOG.md');
  await assert.rejects(f.release(), /Overlapping or uncertain index/);
  draft = true;
  await assert.rejects(f.release(), /Existing release or draft/);
  assert.equal(f.git('rev-parse', 'HEAD'), base);
  assert.equal(await f.read('CHANGELOG.md'), before + 'local\n');
  assert.equal(f.git('diff', '--cached', '--name-only'), 'CHANGELOG.md');
  assert.equal(f.git('diff'), '');
});
