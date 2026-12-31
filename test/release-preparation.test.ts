import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cliVersion as original, workflowUpgradeSources} from '../src/version.ts';
import {guide, releaseCheckout as fixture} from './helpers/release-checkout.ts';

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

test('release edits and verified commit preserve unrelated staging and working files', async t => {
  const f = await fixture(t);
  await f.put('staged.txt', 'staged content\n');
  f.git('add', 'staged.txt');
  await f.put('staged.txt', 'later unstaged content on the same path\n');
  await f.put('work.txt', 'worktree content\n');
  await f.put('new.txt', 'untracked content\n');
  const state = f.git('status', '--porcelain');
  const staged = f.git('diff', '--cached', '--binary');
  const unstaged = f.git('diff', '--binary');
  const review = await f.plan();
  assert.equal(f.git('status', '--porcelain'), state);
  assert.equal(review.state, 'planned');
  assert.equal(review.version, patchVersion);
  assert.ok(!review.diff.includes('staged.txt'));
  assert.ok(!review.diff.includes('new.txt'));
  assert.ok(review.diff.includes(f.releasedHash));
  const evidence = [review.file, review.reviewId];
  const applied = await f.call('apply', ...evidence);
  assert.equal(applied.diff, review.diff);
  assert.equal(f.git('rev-parse', 'HEAD'), review.base);
  const manifest = JSON.parse(await f.read('package.json'));
  const lock = JSON.parse(await f.read('package-lock.json'));
  assert.deepEqual([manifest.version, lock.version, lock.packages[''].version], Array(3).fill(review.version));
  const upgradeSources = [...workflowUpgradeSources, original].map(version => "'" + version + "'").join(', ');
  assert.ok((await f.read('src/version.ts')).includes('[' + upgradeSources + ']'));
  assert.ok((await f.read('scripts/inspection/selection.ts')).includes("inspectionProjectPin = '" + patchVersion + "'"));
  assert.ok((await f.read('scripts/inspection/qualify.ts')).includes("baselineVersion = '" + original + "'"));
  assert.ok((await f.read('docs/usage.md')).includes('mad-openspec@' + patchVersion));
  assert.ok((await f.read('README.md')).includes('mad-openspec-' + patchVersion + '.tgz /absolute/path/to/' + original));
  assert.ok((await f.read('scripts/inspection/README.md')).includes('updated from ' + original + ' to ' + patchVersion));
  const changelog = await f.read('CHANGELOG.md');
  assert.ok(changelog.includes('## [' + patchVersion + '] · ' + review.date + '\n\n- Restore workflow repairs'));
  assert.ok(changelog.includes('migrated BMAD ' + manifest.dependencies['bmad-method'] + ' projects'));

  await assert.rejects(f.call('commit', review.file, '0'.repeat(64)), /does not match the reviewed ID/);
  assert.equal(f.git('rev-parse', 'HEAD'), review.base);
  const verified = await f.call('commit', ...evidence);
  assert.equal(verified.state, 'verified');
  assert.equal(verified.source, f.git('rev-parse', 'HEAD'));
  assert.equal(f.git('rev-parse', 'HEAD^'), review.base);
  assert.equal(f.git('diff', '--full-index', '--binary', 'HEAD^', 'HEAD'), review.diff.trimEnd());
  assert.equal(f.git('status', '--porcelain'), state);
  assert.equal(f.git('diff', '--cached', '--binary'), staged);
  assert.equal(f.git('diff', '--binary'), unstaged);
  assert.equal(await f.read('new.txt'), 'untracked content\n');
  assert.deepEqual(await f.call('verify', ...evidence), verified);
  await assert.rejects(f.call('commit', ...evidence), /base commit changed/);

  f.git('commit', '--amend', '--no-edit', '-q');
  await assert.rejects(f.call('verify', ...evidence), /differs from the approved release diff/);
});

test('overlap, changed base, changed diff and newly released targets stop before writes', async t => {
  const f = await fixture(t);
  const originalChangelog = await f.read('CHANGELOG.md');
  await f.put('CHANGELOG.md', 'local edit\n' + originalChangelog);
  await assert.rejects(f.plan(), /Overlapping working tree changes/);
  assert.equal(await f.read('CHANGELOG.md'), 'local edit\n' + originalChangelog);
  await f.put('CHANGELOG.md', originalChangelog);
  const initial = await f.plan();
  const evidence = [initial.file, initial.reviewId];

  await f.put('docs/usage.md', (await f.read('docs/usage.md')) + '\nStaged edit.\n');
  f.git('add', 'docs/usage.md');
  const staged = f.git('diff', '--cached');
  await assert.rejects(f.call('apply', ...evidence), /Overlapping or uncertain index entry/);
  assert.equal(f.git('diff', '--cached'), staged);
  assert.equal(JSON.parse(await f.read('package.json')).version, original);
  f.git('restore', '--source=HEAD', '--staged', '--worktree', 'docs/usage.md');

  await f.call('apply', ...evidence);
  const plannedChangelog = await f.read('CHANGELOG.md');
  await f.put('CHANGELOG.md', plannedChangelog + '\nEdited after review.\n');
  await assert.rejects(f.call('commit', ...evidence), /Overlapping working tree changes/);
  assert.equal(await f.read('CHANGELOG.md'), plannedChangelog + '\nEdited after review.\n');
  await f.put('CHANGELOG.md', plannedChangelog);
  f.published.add(initial.version);
  await assert.rejects(f.call('commit', ...evidence), /already released or has a conflicting ref/);
  f.published.delete(initial.version);

  f.git('commit', '--allow-empty', '-qm', 'New source revision');
  const state = f.git('status', '--porcelain');
  await assert.rejects(f.call('commit', ...evidence), /base commit changed/);
  assert.equal(f.git('status', '--porcelain'), state);
  assert.equal(await f.read('CHANGELOG.md'), plannedChangelog);
});
