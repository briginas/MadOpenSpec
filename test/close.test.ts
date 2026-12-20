import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, rm, access} from 'node:fs/promises';
import path from 'node:path';
import {readyChangeFixture, snapshot} from './helpers/project.ts';
import {readRegistry} from '../src/state.ts';
const mod = await import('../src/close.ts');

test('reject-incomplete-or-empty-tasks', async t => {
  const {project, root, changeDir, adapter} = await readyChangeFixture(t);
  assert.equal(typeof mod.closeChange, 'function');
  for (const content of ['# Tasks\n', '# Tasks\n- [x] сделано\n- [ ] ещё работа\n']) {
    await writeFile(path.join(changeDir, 'tasks.md'), content);
    await assert.rejects(mod.closeChange(project, 'story-1-2', adapter), {code: 'INCOMPLETE_TASKS'});
  }
  assert.equal(adapter.calls.some(([name]) => name === 'archive'), false);
  assert.match(await readFile(path.join(root, 'out/initiative-demo/tickets/epic-1/tickets/story-item-2-plan.md'), 'utf8'), /ready-for-dev/);
});
test('reject-missing-artifacts', async t => {
  const {project, changeDir, adapter} = await readyChangeFixture(t);
  await rm(path.join(changeDir, 'design.md'));
  assert.equal(typeof mod.closeChange, 'function');
  await assert.rejects(mod.closeChange(project, 'story-1-2', adapter), {code: 'MISSING_ARTIFACTS'});
  assert.equal(adapter.calls.some(([name]) => name === 'archive'), false);
});
test('strict-validation-blocks-close', async t => {
  const {project, root, adapter} = await readyChangeFixture(t);
  adapter.validate = async () => {throw Object.assign(new Error('strict warning'), {code: 'OPENSPEC_FAILED'});};
  assert.equal(typeof mod.closeChange, 'function');
  await assert.rejects(mod.closeChange(project, 'story-1-2', adapter), {code: 'OPENSPEC_FAILED'});
  assert.equal(adapter.calls.some(([name]) => name === 'archive'), false);
  assert.equal((await readRegistry(root)).stories['1.2'].phase, 'active');
});
test('archive-before-bmad', async t => {
  const {root, project, adapter} = await readyChangeFixture(t);
  const archive = adapter.archive;
  adapter.archive = async id => {
    assert.match(await readFile(path.join(root, 'out/initiative-demo/tickets/epic-1/tickets/story-item-2-plan.md'), 'utf8'), /ready-for-dev/);
    assert.equal((await readRegistry(root)).stories['1.2'].phase, 'archiving');
    return archive(id);
  };
  assert.equal(typeof mod.closeChange, 'function');
  const result = await mod.closeChange(project, 'story-1-2', adapter);
  assert.equal(result.phase, 'closed');
  assert.ok(result.archivePath);
  assert.match(result.archivePath, /archive\/2026-11-09-story-1-2/);
  assert.match(await readFile(path.join(root, 'out/initiative-demo/tickets/epic-1/tickets/story-item-2-plan.md'), 'utf8'), /done/);
  await access(path.join(root, result.archivePath, '.mad-openspec-link.json'));
  const before = await snapshot(root);
  await mod.closeChange(project, 'story-1-2', adapter);
  assert.deepEqual(await snapshot(root), before);
  assert.equal(adapter.calls.filter(([name]) => name === 'archive').length, 1);
});
test('does-not-run-project-checks', async t => {
  const {project, adapter, root} = await readyChangeFixture(t);
  // Any attempted shell/project check would fail the operation.
  await writeFile(path.join(root, 'package.json'), '{"scripts":{"test":"exit 99","build":"exit 99","lint":"exit 99"}}');
  assert.equal(typeof mod.closeChange, 'function');
  await mod.closeChange(project, 'story-1-2', adapter);
  assert.equal(adapter.calls.some(([name]) => /test|lint|typecheck|build|exec/.test(name)), false);
});
test('resume-after-bmad-write-failure', async t => {
  const {project, root, adapter} = await readyChangeFixture(t);
  const planPath = path.join(root, 'out/initiative-demo/tickets/epic-1/tickets/story-item-2-plan.md');
  const before = await readFile(planPath, 'utf8');
  const archive = adapter.archive;
  adapter.archive = async id => {
    const receipt = await archive(id);
    await writeFile(planPath, '{bad YAML');
    return receipt;
  };
  assert.equal(typeof mod.closeChange, 'function');
  await assert.rejects(mod.closeChange(project, 'story-1-2', adapter), {code: 'SOURCE_CHANGED'});
  assert.equal((await readRegistry(root)).stories['1.2'].phase, 'archived');
  await writeFile(planPath, before);
  const result = await mod.closeChange(project, 'story-1-2', adapter);
  assert.equal(result.phase, 'closed');
  assert.ok(result.archivePath);
  assert.equal(adapter.calls.filter(([name]) => name === 'archive').length, 1);
});
test('uncertain-archive-needs-recovery', async t => {
  const {project, root, adapter} = await readyChangeFixture(t);
  const archive = adapter.archive;
  adapter.archive = async id => {await archive(id); throw new Error('Lost receipt');};
  assert.equal(typeof mod.closeChange, 'function');
  await assert.rejects(mod.closeChange(project, 'story-1-2', adapter), {code: 'RECOVERY_REQUIRED'});
  assert.equal((await readRegistry(root)).stories['1.2'].phase, 'recovery-required');
  await assert.rejects(mod.closeChange(project, 'story-1-2', adapter), {code: 'RECOVERY_REQUIRED'});
  assert.match(await readFile(path.join(root, 'out/initiative-demo/tickets/epic-1/tickets/story-item-2-plan.md'), 'utf8'), /ready-for-dev/);
  assert.equal(adapter.calls.filter(([name]) => name === 'archive').length, 1);
});
test('unchanged-archive-failure-can-be-retried', async t => {
  const {project, root, adapter} = await readyChangeFixture(t);
  const archive = adapter.archive;
  adapter.archive = async () => {throw Object.assign(new Error('Native conflict before write'), {code: 'OPENSPEC_FAILED'});};
  assert.equal(typeof mod.closeChange, 'function');
  await assert.rejects(mod.closeChange(project, 'story-1-2', adapter), {code: 'OPENSPEC_FAILED'});
  assert.equal((await readRegistry(root)).stories['1.2'].phase, 'active');
  adapter.archive = archive;
  assert.equal((await mod.closeChange(project, 'story-1-2', adapter)).phase, 'closed');
});
test('close preserves concurrent plan edits and stops before archive', async t => {
  const {project, root, paths, adapter, link} = await readyChangeFixture(t);
  const plan = path.join(root, paths.plan);
  const edited = (await readFile(plan, 'utf8')).replace('ready-for-dev', 'review');
  const validate = adapter.validate;
  adapter.validate = async id => {
    const result = await validate(id);
    await writeFile(plan, edited);
    return result;
  };
  await assert.rejects(mod.closeChange(project, link.changeId, adapter), {code: 'SOURCE_CHANGED'});
  assert.equal(await readFile(plan, 'utf8'), edited);
  assert.equal((await readRegistry(root)).stories['1.2'].phase, 'active');
  assert.equal(adapter.calls.some(([name]) => name === 'archive'), false);
});
