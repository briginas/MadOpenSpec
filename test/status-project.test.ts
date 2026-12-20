import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {rm, symlink} from 'node:fs/promises';
import {fixture, initiative, invoke, put, ticket, tree} from './helpers/bmad7.ts';
import {snapshot} from './helpers/project.ts';
import {methodManifest} from '../src/bmad7-install.ts';
import type {StatusReport} from '../src/types.ts';

const index = initiative + '/tickets/tickets.toml';
const directory = initiative + '/tickets/epic-1/tickets/';

async function views(f: Awaited<ReturnType<typeof fixture>>, code: number, epicAvailable = true) {
  const before = await snapshot(f.root);
  const read = async (...flags: string[]) => {
    const result = await invoke(f, 'status', ...flags);
    assert.equal(result.code, code, result.out + result.err);
    assert.equal(result.err, '');
    assert.deepEqual(await snapshot(f.root), before);
    return result.out;
  };
  const json = await read('--json');
  assert.equal(await read('--summary', '--json'), json);
  const report: StatusReport = JSON.parse(json);
  assert.equal(report.schemaVersion, 1);
  assert.deepEqual(report.inputs.sprintStatus, {state: 'unknown', path: null});
  const text = await read(), summary = await read('--summary');
  const epic = epicAvailable ? await read('--epic', '1') : '';
  assert.doesNotMatch([text, summary, epic, ...report.summary.nextSteps].join('\n'), /sprint|Dependencies field/i);
  return {report, text, summary, epic};
}

test('ticket views preserve raw states, sources and counts before and after connection', async t => {
  const f = await fixture(t);
  await tree(f.root, [
    {...ticket('1.10', 'done'), title: 'Показать отчёт'}, ticket('1.2', '', [], [], true), ticket('1.1'),
    ticket('1.3', 'blocked', [1]), ticket('1.4', 'built'), ticket('1.5', 'in-review')
  ]);
  for (const connected of [false, true]) {
    if (connected) assert.equal((await invoke(f, 'connect')).code, 0);
    const {report, text, summary, epic} = await views(f, 0);
    assert.equal(report.inputs.connection.state, connected ? 'present' : 'missing');
    assert.deepEqual(report.inputs.initiative, {path: initiative, state: 'present'});
    assert.deepEqual(report.inputs.backlog, {path: index, state: 'present'});
    assert.equal(report.summary.stage, connected ? 'implementation' : 'not-connected');
    assert.deepEqual(report.summary.activeStoryIds, ['1.3', '1.4', '1.5']);
    assert.deepEqual(report.summary.counts, {total: 6, 'not-started': 2, prepared: 0, 'in-progress': 3, 'tasks-complete': 0, done: 1, attention: 0, unknown: 0});
    assert.equal(report.stories.find(row => row.storyId === '1.10')?.title, 'Показать отчёт');
    assert.deepEqual(report.epics[0].counts, report.summary.counts);
    assert.deepEqual(report.epics[0].storyIds, ['1.1', '1.2', '1.3', '1.4', '1.5', '1.10']);
    assert.deepEqual(report.stories.map(s => s.bmadStatus), ['planned', 'backlog', 'blocked', 'built', 'in-review', 'done']);
    for (const row of report.stories) {
      const id = row.storyId.split('.')[1];
      const planned = Number(id) > 2;
      assert.deepEqual(row.ticket, {
        initiative, epicSlug: 'epic-1', entryId: id, index: directory + 'tickets.toml',
        leaf: id === '2' ? directory + 'story-2.md' : null,
        plan: planned ? directory + 'story-item-' + id + '-plan.md' : null,
        planStatus: planned ? row.bmadStatus : null
      });
      assert.equal(row.tasks, null);
      assert.equal(row.dependencyState, connected ? (id === '3' ? 'blocked' : 'ready') : 'unknown');
      for (const output of [summary, epic]) {
        const line = output.split('\n').find(line => line.includes(row.title! + ' '));
        assert.ok(line);
        assert.ok(line.includes('BMAD: ' + row.bmadStatus));
        assert.ok(line.includes(row.ticket.leaf ?? row.ticket.index));
        assert.ok(line.includes(row.ticket.plan ?? 'no plan'));
      }
    }
    assert.match(epic, /1 of 6 closed/);
    assert.match(summary, /closed 1\/6/);
    for (const output of [text, summary]) {
      assert.match(output, /Stories: 6 .*In progress: 3 .*Not started: 2 .*Closed: 1/);
      assert.match(output, connected ? /waiting for 1.1/ : /mad-openspec connect/);
      for (const state of ['blocked', 'built', 'in-review']) assert.ok(output.includes('BMAD: ' + state));
    }
  }
  for (const flag of ['--summary', '--bogus']) assert.equal((await invoke(f, 'status', '--summary', flag)).code, 2);
});

test('damaged plans retain independent tickets and identify their source in every view', async t => {
  const f = await fixture(t);
  await tree(f.root, [ticket('1.1', 'done'), ticket('1.2', 'built')]);
  const plan = directory + 'story-item-1-plan.md';
  for (const connected of [false, true]) {
    if (connected) {
      await tree(f.root, [ticket('1.1', 'done'), ticket('1.2', 'built')]);
      assert.equal((await invoke(f, 'connect')).code, 0);
    }
    await put(f.root, plan, '---\nticket: 1\nstatus: [\n---\n');
    const {report, text, summary, epic} = await views(f, 1);
    assert.equal(report.summary.stage, 'attention');
    assert.equal(report.summary.counts.unknown, 1);
    assert.equal(report.summary.counts.done, 0);
    assert.deepEqual(report.epics[0].counts, report.summary.counts);
    const [broken, healthy] = report.stories;
    assert.equal(broken.bmadStatus, null);
    assert.equal(broken.dependencyState, 'unknown');
    assert.ok(broken.issues.some(issue => issue.code === 'INVALID_TICKET_SOURCE' && issue.path === plan));
    assert.equal(healthy.workflowState, 'in-progress');
    assert.equal(healthy.dependencyState, connected ? 'ready' : 'unknown');
    for (const output of [text, summary, epic]) {
      assert.ok(output.includes(plan));
      assert.match(output, /BMAD: built/);
      assert.match(output, /1\.1 +INVALID_TICKET_SOURCE/);
    }
  }
});

test('uninstalled Method, absent initiatives and confirmed empty backlogs have distinct guidance', async t => {
  const f = await fixture(t);
  const absent = await views(f, 0, false);
  assert.equal(absent.report.inputs.initiative?.state, 'missing');
  assert.equal(absent.report.summary.stage, 'planning');
  assert.match(absent.text, /Create a local BMAD 7 initiative/);
  await tree(f.root, []);
  await put(f.root, index, 'epic = []\n');
  const empty = await views(f, 0, false);
  assert.equal(empty.report.inputs.backlog.state, 'present');
  assert.equal(empty.report.summary.counts.total, 0);
  assert.equal(empty.report.summary.stage, 'planning');
  assert.match(empty.text, /Prepare stories/);
  await rm(path.join(f.root, methodManifest));
  const unknown = await views(f, 0, false);
  assert.equal(unknown.report.inputs.initiative?.state, 'unknown');
  assert.equal(unknown.report.inputs.backlog.state, 'unknown');
  assert.equal(unknown.report.summary.stage, 'unknown');
  assert.match(unknown.text, /mad-openspec setup/);
});

test('ambiguous selection and damaged saved sources never switch initiatives', async t => {
  const f = await fixture(t);
  await tree(f.root);
  const second = 'out/initiative-second';
  await tree(f.root, [ticket('1.1', 'done')], second);
  const ambiguous = await views(f, 1, false);
  assert.deepEqual(ambiguous.report.inputs.initiative, {state: 'ambiguous', path: null, candidates: [initiative, second]});
  assert.match(ambiguous.text, /connect --initiative/);
  assert.equal((await invoke(f, 'connect', '--initiative', initiative)).code, 0);
  assert.equal((await invoke(f, 'status', '--json')).json.inputs.initiative.path, initiative);

  for (const state of ['invalid', 'missing']) {
    if (state === 'invalid') await put(f.root, index, '[[epic');
    else await rm(path.join(f.root, index));
    const {report, text, summary} = await views(f, 1, false);
    assert.deepEqual(report.inputs.initiative, {state: 'present', path: initiative});
    assert.deepEqual(report.inputs.backlog, {state, path: index});
    assert.equal(report.summary.stage, 'attention');
    assert.equal(report.summary.counts.done, 0);
    assert.equal(report.issues[0].path, index);
    for (const output of [text, summary]) assert.ok(output.includes(index));
    const before = await snapshot(f.root);
    const epic = await invoke(f, 'status', '--epic', '1');
    assert.equal(epic.code, 1);
    assert.equal(epic.out, '');
    assert.ok(epic.err.includes(index));
    assert.deepEqual(await snapshot(f.root), before);
  }

  await put(f.root, '.mad-openspec/config.json', '{bad');
  const {report} = await views(f, 1, false);
  assert.equal(report.inputs.connection.state, 'invalid');
  assert.equal(report.issues[0].code, 'INVALID_CONFIG');
  assert.equal(report.stories.length, 0);
});

test('preconnect inspection rejects foreign tickets and orphaned registries',async t=>{
  const f = await fixture(t), outside = await fixture(t);
  await tree(f.root);
  await tree(outside.root);
  const file = initiative+'/tickets/tickets.toml';
  await rm(path.join(f.root,file));
  await symlink(path.join(outside.root,file),path.join(f.root,file));
  assert.equal((await invoke(f,'status','--json')).json.issues[0].code,'UNSAFE_PATH');
  await rm(path.join(f.root,file));
  await tree(f.root,[ticket('1.1','done')]);
  await put(f.root,'.mad-openspec/registry.json','{"schemaVersion":1,"stories":{}}');
  const result = await invoke(f,'status','--json');
  assert.equal(result.code,1);
  assert.equal(result.json.summary.counts.done,0);
  assert.equal(result.json.stories[0].dependencyState,'unknown');
});
