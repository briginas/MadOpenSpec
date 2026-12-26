import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {configPath} from '../scripts/inspection/report.ts';
import {digest} from '../scripts/inspection/session.ts';
import {ownershipHash} from '../src/state.ts';
import {verifyReceipt} from '../src/close.ts';
import type {Project, StoryLink} from '../src/types.ts';
import {initiative, entries, plan, leaf, doc, project, inspect, type Files} from './helpers/inspection.ts';

const registry = '.mad-openspec/registry.json';
const archive = 'openspec/changes/archive/2026-01-03-story-1-1';
const marker = '.mad-openspec-link.json';
const delta = 'specs/nested/example/spec.md';
const main = 'openspec/' + delta;
const hash = (s: string) => digest(Buffer.from(s));
const tasks = {total: 2, completed: 2, remaining: 0};
const archived = (name: string) => archive + '/' + name;

function fixture(phase: 'closed' | 'archived' = 'closed', migrated = false) {
  const data = project();
  const original = migrated
    ? {statusKey: '1-1-old', source: 'old.md', storyFile: null, hashes: {'old.md': hash('old')}}
    : undefined;
  data[plan] = doc('ticket: 1\nstatus: done');
  data[archived(marker)] = JSON.stringify({
    schemaVersion: 1,
    storyId: '1.1',
    changeId: 'story-1-1',
    source: original?.source ?? entries(1),
    inputHash: hash('input'),
  });
  data[archived('tasks.md')] = '- [x] One\r\n+ [ X ] Two';
  data[archived(delta)] = '## ADDED Requirements\n';
  data[archived('extra/notes.txt')] = 'notes';
  data[main] = 'current';
  const link: StoryLink = {
    source: entries(1),
    statusKey: initiative + '#1.1',
    storyFile: leaf,
    changeId: 'story-1-1',
    inputHash: hash('input'),
    phase,
    archivePath: archive,
    original,
    receipt: {
      archive: {change: 'story-1-1', archivedAs: archive.split('/').at(-1)!, path: archive, specsUpdated: true},
      deltaHashes: {},
      mainSpecs: {[main]: hash('current')},
      tasks: {...tasks},
    },
  };
  if (original) {
    data[configPath] = JSON.stringify({
      ...JSON.parse(data[configPath]),
      migration: {initiative, links: {'1.1': ownershipHash(link)}},
    });
    data[entries(1)] = data[entries(1)].replace('id=1\n', 'id=1\nv6_key="1-1-old"\n');
  }
  const receipt = link.receipt!;
  function save() {
    data[registry] = JSON.stringify({schemaVersion: 1, stories: {'1.1': link}});
  }
  function seal() {
    receipt.deltaHashes = Object.fromEntries(
      Object.keys(data)
        .filter((p) => p.startsWith(archive + '/'))
        .map((p) => [p.slice(archive.length + 1), hash(data[p])]),
    );
    save();
  }
  seal();
  return {data, link, receipt, save, seal};
}
const first = async (data: Files) => (await inspect(data)).stories[0];

test('verified native and migrated archives agree with trusted close, even after later edits', async (t) => {
  for (const migrated of [false, true]) {
    const {data, link, seal} = fixture('closed', migrated);
    data[main] = 'later';
    const root = mkdtempSync(join(tmpdir(), 'closure-reference-'));
    t.after(() => rmSync(root, {recursive: true, force: true}));
    for (const [path, body] of Object.entries(data)) {
      mkdirSync(dirname(join(root, path)), {recursive: true});
      writeFileSync(join(root, path), body);
    }
    const project = {root, config: JSON.parse(data[configPath])} as Project;
    const verified = await verifyReceipt(project, '1.1', link, {checkMain: false});
    const result = await inspect(data);
    assert.deepEqual(result.issues, []);
    const row = result.stories[0];
    assert.equal(result.stories[1].dependencyState, 'ready');
    assert.deepEqual([row.workflowState, row.closure, row.tasks], ['done', 'closed', verified]);
    data[archived(marker)] = data[archived(marker)].replace('story-1-1', 'story-1-2');
    seal();
    const conflict = await first(data);
    assert.deepEqual(
      [conflict.bmadStatus, conflict.linkState, conflict.closure, conflict.tasks],
      ['done', 'unknown', 'unknown', null],
    );
    assert.equal(conflict.issues[0].code, 'CHANGE_CONFLICT');
  }
});

test('exclusive location, archive identity, synchronization and exact raw file set are required', async () => {
  for (const change of [
    ({data}) => {
      data['openspec/changes/story-1-1/' + marker] = '{}';
    },
    ({data}) => {
      data[archived('extra/new')] = 'new';
    },
    ({data}) => {
      delete data[archived('extra/notes.txt')];
    },
    ({data}) => {
      data[archived('tasks.md')] = data[archived('tasks.md')].replace('\r\n', '\n');
    },
    ({receipt}) => {
      receipt.archive.change = 'story-2-2';
    },
    ({receipt}) => {
      receipt.archive.archivedAs = 'other';
    },
    ({receipt}) => {
      receipt.archive.path = 'elsewhere';
    },
    ({receipt}) => {
      receipt.archive.specsUpdated = false;
    },
    ({receipt}) => {
      receipt.deltaHashes['../outside'] = hash('outside');
    },
    ({receipt}) => {
      receipt.deltaHashes[marker] = hash('wrong');
    },
    ({link}) => {
      link.receipt = null;
    },
  ] as ((f: ReturnType<typeof fixture>) => void)[]) {
    const f = fixture();
    change(f);
    f.save();
    const row = await first(f.data);
    assert.deepEqual([row.closure, row.tasks, row.bmadStatus], ['unknown', null, 'done']);
    assert.ok(row.issues.length);
  }
  const {receipt, data, save} = fixture();
  receipt.archive.specsUpdated = false;
  receipt.archive.totals = {added: 0, modified: 0, removed: 0, renamed: 0};
  save();
  assert.equal((await first(data)).closure, 'closed');
  receipt.archive.totals.renamed = 1;
  save();
  assert.equal((await first(data)).closure, 'unknown');
});

test('archived checklists require nonempty matching completed counts', async () => {
  for (const value of [undefined, '', '- [ ] open', '- [x] one']) {
    const {data, seal} = fixture();
    if (value === undefined) delete data[archived('tasks.md')];
    else data[archived('tasks.md')] = value;
    seal();
    const row = await first(data);
    assert.equal(row.tasks, null);
    assert.equal(row.issues[0].code, 'INVALID_TASK_RECEIPT');
    assert.equal(row.closure, 'unknown');
  }
  for (const key of ['total', 'completed', 'remaining'] as const) {
    const {data, receipt, save} = fixture();
    receipt.tasks[key]++;
    save();
    assert.equal((await first(data)).issues[0].code, 'INVALID_TASK_RECEIPT');
  }
});

test('main maps follow the saved root and delta operations, never arbitrary receipt paths', async () => {
  const {data, receipt, seal} = fixture('archived');
  data[archived(delta)] = '## REMOVED Requirements\n~~~\n## ADDED Requirements\n~~~';
  delete data[main];
  receipt.mainSpecs[main] = null;
  seal();
  assert.equal((await first(data)).closure, 'open');
  const changed = await inspect(data, (p) => {
    if (p === main) data[p] = 'appeared';
  });
  assert.equal(changed.stories[0].issues[0].code, 'SOURCE_CHANGED');
  assert.equal(changed.stories[0].closure, 'unknown');
  assert.equal((await first(data)).closure, 'unknown');
  delete data[main];
  data[archived(delta)] += '\n## MODIFIED Requirements';
  seal();
  assert.equal((await first(data)).closure, 'unknown');
  for (const phase of ['closed', 'archived'] as const) {
    const f = fixture(phase);
    for (const bad of [
      {},
      {[main]: 'bad'},
      {'../outside': hash('test')},
      {[main]: hash('current'), 'openspec/specs/extra/spec.md': hash('test')},
    ] as Record<string, string>[]) {
      f.receipt.mainSpecs = bad;
      f.save();
      assert.equal((await first(f.data)).closure, 'unknown');
    }
    delete f.data[archived(delta)];
    f.receipt.mainSpecs = {[main]: hash('current')};
    f.seal();
    assert.equal((await first(f.data)).closure, phase === 'closed' ? 'closed' : 'unknown');
  }
  const nested = fixture('archived').data;
  for (const p of Object.keys(nested))
    if (p.startsWith('openspec/')) {
      nested['sub/' + p] = nested[p];
      delete nested[p];
    }
  nested[registry] = nested[registry].replaceAll('"openspec/', '"sub/openspec/');
  nested[configPath] = nested[configPath].replace('"root":"."', '"root":"sub"');
  assert.equal((await first(nested)).closure, 'open');
});

test('pending plan and registry updates stay open with verified counts, without repairs', async () => {
  for (const value of [undefined, 'built', 'done']) {
    const {data} = fixture('archived');
    if (value) data[plan] = doc('ticket: 1\nstatus: ' + value);
    else delete data[plan];
    const before = structuredClone(data);
    const report = await inspect(data);
    assert.deepEqual(data, before);
    const row = report.stories[0];
    assert.deepEqual(
      [report.availability, row.closure, row.workflowState, row.tasks],
      ['partial', 'open', 'attention', tasks],
    );
    assert.equal(row.issues[0].code, 'BMAD_UPDATE_PENDING');
    data[main] = 'later';
    const failed = await first(data);
    assert.deepEqual([failed.closure, failed.tasks], ['unknown', tasks]);
    assert.equal(failed.issues[0].code, 'RECOVERY_REQUIRED');
  }
  for (const status of [doc('ticket: 1\nstatus: built'), 'DENIED']) {
    const row = await first({...fixture().data, [plan]: status});
    assert.deepEqual([row.workflowState, row.closure, row.tasks], ['attention', 'unknown', tasks]);
    assert.ok(row.issues.length);
  }
});

test('drift invalidates only consumers, preserving other closures and verified counts', async () => {
  for (const path of [
    registry,
    archived(marker),
    archive,
    archived('tasks.md'),
    archived('extra'),
    archived(delta),
    plan,
  ]) {
    const {data} = fixture();
    const result = await inspect(data, (p) => {
      if (p !== path) return;
      if (p === archived('extra')) data[p + '/late'] = 'added';
      else return '2';
    });
    const row = result.stories[0];
    assert.equal(result.availability, 'partial', path);
    assert.equal(result.stories[1].dependencyState, 'unknown');
    assert.ok(result.stories[1].issues.some((i) => i.code === 'SOURCE_CHANGED' && i.path === path));
    assert.ok(
      row.issues.some((i) => i.code === 'SOURCE_CHANGED' && i.path === path),
      path,
    );
    assert.equal(row.closure, 'unknown');
    assert.deepEqual(row.tasks, path === plan ? tasks : null);
    if (path !== registry && path !== plan) assert.equal(result.stories[1].closure, 'open');
  }
  const {data, link} = fixture('archived');
  const second = JSON.parse(
    JSON.stringify(link)
      .replaceAll('story-1-1', 'story-1-2')
      .replace('#1.1', '#1.2')
      .replace('story-a.md', 'story-b.md'),
  );
  for (const p of Object.keys(data))
    if (p.startsWith(archive + '/')) {
      const body = data[p].replaceAll('story-1-1', 'story-1-2').replace('"1.1"', '"1.2"');
      data[p.replace('story-1-1', 'story-1-2')] = body;
      second.receipt.deltaHashes[p.slice(archive.length + 1)] = hash(body);
    }
  data[registry] = JSON.stringify({schemaVersion: 1, stories: {'1.1': link, '1.2': second}});
  let rechecks = 0;
  const r = await inspect(data, (p) => {
    if (p === main) {
      rechecks++;
      return '2';
    }
  });
  assert.equal(rechecks, 1);
  for (const row of r.stories.slice(0, 2)) {
    assert.equal(row.closure, 'unknown');
    assert.deepEqual(row.tasks, tasks);
    assert.equal(row.issues[0].code, 'SOURCE_CHANGED');
  }
  assert.equal(r.stories[2].closure, 'open');
});

test('verified pending writes block even after the plan write, damaged receipts and drift withhold readiness', async () => {
  const {data, receipt, save} = fixture('archived');
  const r = await inspect(data);
  assert.equal(r.stories[0].dependencyState, 'unknown');
  assert.equal(r.stories[1].dependencyState, 'blocked');
  assert.equal(r.stories[1].blockedBy[0].phase, 'archived');
  const drift = await inspect(data, (p) => (p === main ? '2' : undefined));
  assert.equal(drift.stories[1].dependencyState, 'unknown');
  assert.ok(drift.stories[1].issues.some((i) => i.path === main && i.code === 'SOURCE_CHANGED'));
  receipt.tasks.completed = 0;
  save();
  const bad = await inspect(data);
  assert.equal(bad.stories[1].dependencyState, 'unknown');
  assert.deepEqual(bad.stories[1].blockedBy, []);
});
