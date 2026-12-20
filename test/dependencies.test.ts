import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, rm} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {tree, ticket, put, initiative, liveReader, invoke} from './helpers/bmad7.ts';
import {localMethod, nativeTickets, index} from './helpers/upgrade.ts';
import {ticketScript} from '../src/bmad7-install.ts';
import {extractDependencies, checkDependencies, readDependencyContext, invalidateChangedCheck} from '../src/dependencies.ts';
import {configuredFixture, readyChangeFixture, snapshot} from './helpers/project.ts';
import {createChange} from '../src/create.ts';
import {closeChange} from '../src/close.ts';
import {readRegistry, writeRegistry} from '../src/state.ts';
test('structured references use shortest chains, visit done intermediates and ignore prose', async t => {
  const f = await configuredFixture(t);
  const rows = [ticket('1.1'),ticket('1.2','done',[1]),ticket('1.3','',[1]),ticket('2.1','',['1.2','1.3','1.1'])];
  await tree(f.root, rows);
  const before = await snapshot(f.root);
  const graph = await extractDependencies(f.project);
  assert.equal(graph.source.files![f.paths.index],createHash('sha256').update(before[f.paths.index]).digest('hex'));
  const check = await checkDependencies(f.project,'2.1');
  assert.deepEqual(check.blockedBy.map(b=>b.storyId),['1.1','1.3']);
  assert.deepEqual(check.blockedBy[0].chain,['2.1','1.1']);
  assert.deepEqual(await snapshot(f.root),before);
  rows[3].after = ['1.2'];
  await tree(f.root,rows);
  assert.deepEqual((await checkDependencies(f.project,'2.1')).blockedBy[0].chain,['2.1','1.2','1.1']);
  const data = await tree(f.root,rows);
  await put(f.root,initiative+'/response.json',JSON.stringify({...data,undeclared_after:[{epic:'epic-1',ref:'1.2'}]}));
  assert.equal((await checkDependencies(f.project,'2.1')).dependencyState,'unknown');
  assert.equal((await checkDependencies(f.project,'1.1')).dependencyState,'ready');
});

test('missing targets, duplicates and self references invalidate affected branches',async t=>{
  const f = await configuredFixture(t);
  await tree(f.root,[ticket('1.1'),ticket('1.2','ready-for-dev',[1,1]),ticket('1.3','',[3]),ticket('1.4','',['9.1'])]);
  const graph = await extractDependencies(f.project);
  assert.deepEqual(graph.stories.map(r=>r.issues[0]?.code),[undefined,'DEPENDENCY_DUPLICATE','DEPENDENCY_SELF_REFERENCE','DEPENDENCY_STORY_MISSING']);
  assert.equal((await checkDependencies(f.project,'1.1')).dependencyState,'ready');
  assert.equal((await checkDependencies(f.project,'1.2')).dependencyState,'invalid');
});

test('linked completion requires closed, receipt, archive, marker, BMAD and registered story file', async t => {
  const f = await readyChangeFixture(t);
  await tree(f.root,[ticket('1.1','',[2]),ticket('1.2','ready-for-dev')]);
  await put(f.root,ticketScript,liveReader);
  const plan = path.join(f.root,f.paths.plan);
  const registry = await readRegistry(f.root);
  for (const phase of ['creating', 'active', 'archiving', 'recovery-required'] as const) {
    registry.stories['1.2'].phase = phase; await writeRegistry(f.root, registry);
    assert.equal((await checkDependencies(f.project, '1.1')).dependencyState, 'blocked', phase);
  }
  registry.stories['1.2'].phase = 'active'; await writeRegistry(f.root, registry);
  await closeChange(f.project, 'story-1-2', f.adapter);
  assert.equal((await checkDependencies(f.project, '1.1')).dependencyState, 'ready');
  await writeFile(path.join(f.root, 'openspec/specs/invitations/spec.md'), '# Changed by a subsequent change\n');
  assert.equal((await checkDependencies(f.project, '1.1')).dependencyState, 'ready');
  const closed = await readRegistry(f.root), link = closed.stories['1.2'];
  const registryFile = path.join(f.root, '.mad-openspec/registry.json');
  const goodRegistry = await readFile(registryFile, 'utf8');
  for (const mutate of [() => {link.receipt = null;}, () => {link.receipt!.tasks.remaining = 1;}, () => {link.statusKey = '1-2-wrong';}, () => {link.storyFile = 'planning/story.md';}]) {
    Object.assign(link, JSON.parse(goodRegistry).stories['1.2']);
    mutate(); await writeRegistry(f.root, closed);
    assert.equal((await checkDependencies(f.project, '1.1')).dependencyState, 'unknown');
  }
  await writeFile(registryFile, goodRegistry);
  await writeFile(plan, (await readFile(plan, 'utf8')).replace('done', 'review'));
  assert.equal((await checkDependencies(f.project, '1.1')).dependencyState, 'unknown');
  await writeFile(plan, (await readFile(plan, 'utf8')).replace('review', 'done'));
  const archive = path.join(f.root, JSON.parse(goodRegistry).stories['1.2'].archivePath);
  const markerFile = path.join(archive, '.mad-openspec-link.json');
  const marker = await readFile(markerFile);
  await writeFile(markerFile, '{}');
  assert.equal((await checkDependencies(f.project, '1.1')).dependencyState, 'unknown');
  await writeFile(markerFile, marker);
  await writeFile(path.join(archive, 'tasks.md'), 'corrupted archive');
  assert.equal((await checkDependencies(f.project, '1.1')).dependencyState, 'unknown');
});

test('source changes invalidate the snapshot, including initially absent registry', async t => {
  const f = await configuredFixture(t);
  for (const file of [f.paths.index, f.paths.plan, '.mad-openspec/config.json', '.mad-openspec/registry.json']) {
    const context = await readDependencyContext(f.project);
    const result = await context.check('1.1'); assert.equal(result.dependencyState, 'ready');
    let before: string | null = null;
    try {before = await readFile(path.join(f.root, file), 'utf8');} catch {}
    await writeFile(path.join(f.root, file), before === null ? '{"schemaVersion":1,"stories":{}}' : before + '\n');
    invalidateChangedCheck(result, await context.verifyUnchanged());
    assert.equal(result.dependencyState, 'unknown'); assert.ok(result.issues.some(i => i.code === 'SOURCE_CHANGED' && i.path === file));
    if (before === null) await rm(path.join(f.root, file)); else await writeFile(path.join(f.root, file), before);
  }
});

test('create, refinement identity and close/recovery remain available with unknown/invalid fields', async t => {
  const f = await configuredFixture(t);
  const data = await tree(f.root,[ticket('1.1'),ticket('1.2','ready-for-dev')]);
  await put(f.root,ticketScript,liveReader);
  await put(f.root,initiative+'/response.json',JSON.stringify({...data,unpinned_after:[{epic:'epic-1',ref:'1.2'}]}));
  const link = await createChange(f.project, {storyId: '1.2', input: f.input}, f.adapter);
  const changeDir = path.join(f.root, 'openspec/changes', link.changeId);
  await writeFile(path.join(changeDir, 'design.md'), '# Design\n');
  const tasks = path.join(changeDir, 'tasks.md'); await writeFile(tasks, (await readFile(tasks, 'utf8')).replaceAll('[ ]', '[x]'));
  const before = await snapshot(changeDir);
  data.tickets[1].after = ['9.1'];
  await put(f.root,initiative+'/response.json',JSON.stringify(data));
  assert.deepEqual(await createChange(f.project, {storyId: '1.2', input: f.input}, f.adapter), link);
  assert.deepEqual(await snapshot(changeDir), before);
  const plan = path.join(f.root, f.paths.plan), oldPlan = await readFile(plan, 'utf8'), archive = f.adapter.archive;
  f.adapter.archive = async id => {const result = await archive(id); await writeFile(plan, '{broken'); return result;};
  await assert.rejects(closeChange(f.project, link.changeId, f.adapter));
  assert.equal((await readRegistry(f.root)).stories['1.2'].phase, 'archived');
  await writeFile(plan, oldPlan);
  await closeChange(f.project, link.changeId, f.adapter);
  assert.equal((await readRegistry(f.root)).stories['1.2'].phase, 'closed');
  const closed = await snapshot(f.root); await closeChange(f.project, link.changeId, f.adapter); assert.deepEqual(await snapshot(f.root), closed);
});

test('pinned Method isolates invalid references and cycles, including deduplicated keys', async t => {
  const f = await localMethod(t);
  await nativeTickets(f.root, true);
  assert.equal((await invoke(f, 'connect')).code, 0);
  const original = await readFile(path.join(f.root, index), 'utf8');
  const check = (id: string) => invoke(f, 'change', 'check', '--story', id, '--json');
  for (const [after, code] of [
    ['[99]', 'DEPENDENCY_STORY_MISSING'], ['[1, "1.1"]', 'DEPENDENCY_DUPLICATE'],
    ['[2]', 'DEPENDENCY_SELF_REFERENCE'], ['["epic-team"]', 'DEPENDENCY_CYCLE']
  ]) {
    await put(f.root, index, original.replace('after=[1]', 'after=' + after));
    const before = await snapshot(f.root);
    const extraction = await invoke(f, 'dependencies', 'extract', '--json');
    assert.equal(extraction.code, 1, extraction.out);
    assert.equal(extraction.json.stories[1]?.extractionState, 'invalid', extraction.out);
    assert.equal(extraction.json.stories[1].dependsOn, null);
    const affected = await check('1.2');
    assert.equal(affected.code, 1, affected.out);
    assert.equal(affected.json.dependencyState, 'invalid');
    assert.ok(affected.json.issues.some((issue: {code: string}) => issue.code === code), affected.out);
    const independent = await check('1.1');
    assert.equal(independent.code, 0, independent.out);
    assert.equal(independent.json.dependencyState, 'ready');
    const status = await invoke(f, 'status', '--json');
    assert.equal(status.code, 1);
    assert.deepEqual(status.json.stories.map((r: {dependencyState: string}) => r.dependencyState), ['ready', 'invalid']);
    assert.deepEqual(await snapshot(f.root), before);
  }

  await put(f.root, index, original + '\n[[entry]]\nid=2\ntype="story"\ntitle="Duplicate"\n');
  const duplicate = await invoke(f, 'dependencies', 'extract', '--json');
  assert.equal(duplicate.code, 1);
  assert.match(duplicate.json.issues[0].message, /two entries with id 2/);
  const ambiguous = await check('1.2');
  assert.equal(ambiguous.code, 1);
  assert.equal(ambiguous.json.dependencyState, 'invalid');
});

test('pinned Method distinguishes inherited gates, sibling chains, drift and cross-epic cycles', async t => {
  const f = await localMethod(t);
  await nativeTickets(f.root);
  const base = '_bmad-output/initiative-demo/tickets/';
  const home = base + 'epic-release/';
  const rootIndex = await readFile(path.join(f.root, base, 'tickets.toml'), 'utf8');
  await put(f.root, base + 'tickets.toml', rootIndex + `
[[epic]]
id = 2
slug = "epic-release"
title = "Release"
after = [{epic = 1}]
`);
  const epic = (after: string) => put(f.root, home + 'epic-release.md',
    `---\ntype: epic\nstatus: in-progress\nafter: ${after}\n---\n`);
  await epic('[]');
  await put(f.root, home + 'tickets/tickets.toml', `
[[entry]]
id = 1
type = "story"
title = "Ship"
after = ["1.2"]
[[entry]]
id = 2
type = "story"
title = "Verify"
after = [1]
`);
  await put(f.root, home + 'tickets/story-ship-plan.md', '---\nticket: 1\nstatus: done\n---\n');
  const team = await readFile(path.join(f.root, index), 'utf8');
  await put(f.root, index, team + 'description="Dependencies: 2.2"\n');
  const connected = await invoke(f, 'connect');
  assert.equal(connected.code, 0, connected.err);
  const check = (id: string) => invoke(f, 'change', 'check', '--story', id, '--json');
  const extract = () => invoke(f, 'dependencies', 'extract', '--json');
  const valid = await extract();
  assert.equal(valid.code, 0, valid.out);
  assert.deepEqual(valid.json.stories.map((r: {dependsOn: string[]}) => r.dependsOn), [[], [], ['1.2'], ['2.1']]);
  const blocked = await check('2.2');
  assert.equal(blocked.code, 1);
  assert.equal(blocked.json.dependencyState, 'blocked');
  assert.deepEqual(blocked.json.blockedBy[0].chain, ['2.2', '2.1', '1.2']);

  await epic('["1.1"]');
  const gated = await check('2.2');
  assert.equal(gated.json.dependencyState, 'blocked', gated.out);
  assert.deepEqual(gated.json.dependsOn, ['2.1', '1.1']);
  assert.deepEqual(gated.json.blockedBy[1].chain, ['2.2', '1.1']);
  await epic('["epic-team"]');
  const whole = await check('2.2');
  assert.deepEqual(whole.json.epicGates, ['epic-team']);
  assert.deepEqual(whole.json.blockedBy.find((row: {storyId: string}) => row.storyId === '1.1').chain, ['2.2', 'epic-team', '1.1']);

  await epic('[]');
  const leaf = home + 'tickets/story-ship.md';
  await put(f.root, leaf, '---\ntype: story\nid: 1\nafter: ["1.1"]\n---\n');
  const uncertain = await extract();
  assert.equal(uncertain.code, 1);
  assert.equal(uncertain.json.stories[2].extractionState, 'unknown', uncertain.out);
  assert.equal(uncertain.json.stories[2].dependsOn, null);
  const unknown = await check('2.2');
  assert.equal(unknown.code, 1);
  assert.equal(unknown.json.dependencyState, 'unknown');
  assert.ok(unknown.json.issues.some((issue: {path: string}) => issue.path === leaf), unknown.out);
  await rm(path.join(f.root, leaf));

  await put(f.root, index, team.trimEnd().replace(/after=\[\]$/, 'after=["2.1"]'));
  const before = await snapshot(f.root);
  const cycle = await check('2.1');
  assert.equal(cycle.code, 1);
  assert.equal(cycle.json.dependencyState, 'invalid', cycle.out);
  assert.deepEqual(cycle.json.issues.find((issue: {code: string}) => issue.code === 'DEPENDENCY_CYCLE').chain,
    ['1.2', '2.1', '1.2']);
  assert.equal((await extract()).code, 1);
  assert.equal((await check('2.2')).json.dependencyState, 'invalid');
  assert.equal((await check('1.1')).code, 0);
  assert.deepEqual(await snapshot(f.root), before);
});

test('readiness rechecks active markers, archive contents, migration and absent plans', async t => {
  const f = await readyChangeFixture(t);
  await tree(f.root, [ticket('1.1','',[2]), ticket('1.2','ready-for-dev')]);
  await put(f.root, ticketScript, liveReader);
  const race = async (id: string, file: string) => {
    const context = await readDependencyContext(f.project);
    const result = await context.check(id);
    assert.equal(result.dependencyState, 'ready');
    const target = path.join(f.root, file);
    const original = await readFile(target).catch(() => null);
    await put(f.root, file, '{}');
    const before = await snapshot(f.root);
    invalidateChangedCheck(result, await context.verifyUnchanged());
    assert.equal(result.dependencyState, 'unknown', file);
    assert.ok(result.issues.some(i => i.code === 'SOURCE_CHANGED'), file);
    assert.deepEqual(await snapshot(f.root), before);
    if (original) await writeFile(target, original);
    else await rm(target);
  };
  await race('1.2', 'openspec/changes/story-1-2/.mad-openspec-link.json');
  const closed = await closeChange(f.project, 'story-1-2', f.adapter);
  for (const name of ['tasks.md', '.mad-openspec-link.json', 'added.md'])
    await race('1.1', path.join(closed.archivePath!, name));
  await race('1.1', '.mad-openspec/migration/pending.json');
  await race('1.1', path.join(path.dirname(f.paths.plan), 'story-item-1-plan.md'));
});

test('pinned Method keeps ownership verifiable during preparation and close with a broken graph', async t => {
  const f = await localMethod(t);
  await nativeTickets(f.root, true);
  assert.equal((await invoke(f, 'connect')).code, 0);
  const original = await readFile(path.join(f.root, index), 'utf8');
  const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json', import.meta.url), 'utf8'));
  input.story.source = index;
  await put(f.root, 'input.json', JSON.stringify(input));
  const create = ['change','create','--story','1.2','--input','input.json'];
  await put(f.root, index, original.replace('after=[1]', 'after=[99]'));
  const tickets = await snapshot(f.root, '_bmad-output');
  const prepared = await invoke(f, ...create);
  assert.equal(prepared.code, 0, prepared.err);
  assert.match(prepared.out, /invalid/);
  assert.deepEqual(await snapshot(f.root, '_bmad-output'), tickets);
  const dir = 'openspec/changes/story-1-2';
  await put(f.root, dir+'/design.md', '# Design');
  await put(f.root, dir+'/tasks.md', '- [x] 1.1 Complete');
  await put(f.root, index, original);
  const before = await snapshot(f.root);
  assert.equal((await invoke(f, ...create)).code, 0);
  assert.deepEqual(await snapshot(f.root), before);
  await put(f.root, index, original.replace('after=[]', 'after=[2]'));
  const close = await invoke(f, 'change','close','story-1-2');
  assert.equal(close.code, 0, close.err);
  assert.equal((await invoke(f, 'change','check','--story','1.2','--json')).json.dependencyState, 'invalid');
});
