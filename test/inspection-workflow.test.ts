import test from 'node:test';
import assert from 'node:assert/strict';
import {configPath} from '../scripts/inspection/report.ts';
import {ownershipHash} from '../src/state.ts';
import {workflowState} from '../src/status-summary.ts';
import {countArchivedTasks} from '../src/openspec.ts';
import type {StoryLink} from '../src/types.ts';
import {initiative, entries, plan, leaf, doc, project, inspect, type Files} from './helpers/inspection.ts';

const registry = '.mad-openspec/registry.json';
const base = 'openspec/changes';
const active = base + '/story-1-1';
const archive = base + '/archive/2026-01-03-story-1-1';
const marker = '/.mad-openspec-link.json';
const checklist = active + '/tasks.md';
const tasks = '- [x] first\r\n  + [~] nested\r\n1) [] last\r\n- [x](ignored)';
const counts = {total: 3, completed: 1, remaining: 2};
const link: StoryLink = {
  source: entries(1),
  statusKey: initiative + '#1.1',
  storyFile: leaf,
  changeId: 'story-1-1',
  inputHash: 'a'.repeat(64),
  phase: 'active',
  archivePath: null,
  receipt: null,
};
const register = (links: Record<string, StoryLink>) => JSON.stringify({schemaVersion: 1, stories: links});
function linked(patch: Partial<StoryLink> = {}, override: Record<string, unknown> = {}): Files {
  const record = {...link, ...patch};
  const dir = record.archivePath ?? active;
  return {
    ...project(),
    [registry]: register({'1.1': record}),
    [dir + marker]: JSON.stringify({
      schemaVersion: 1,
      storyId: '1.1',
      source: link.source,
      inputHash: link.inputHash,
      changeId: link.changeId,
      ...override,
    }),
    [dir + '/.openspec.yaml']: 'schema: spec-driven',
    [dir + '/tasks.md']: tasks,
  };
}
const first = async (data: Files) => (await inspect(data)).stories[0];

test('ownership uses the saved ticket, current source and exclusive location', async () => {
  const data = linked();
  data[leaf] = doc('type: story\nid: 1\ntitle: Renamed');
  data[leaf.replace('demo', 'other')] = doc('type: story\nid: 1\ntitle: Other');
  const r = await inspect(data);
  assert.deepEqual(r.issues, []);
  assert.equal(r.stories[0].title, 'Renamed');
  assert.equal(r.stories[0].changeId, 'story-1-1');
  const archived = await first(linked({phase: 'closed', archivePath: archive}));
  assert.equal(archived.archivePath, archive);
  assert.equal(archived.phase, 'closed');
  assert.equal(archived.closure, 'unknown');
  assert.equal(archived.tasks, null);
  for (const bad of [
    linked({statusKey: 'other#1.1'}),
    linked({source: 'out/other'}),
    linked({storyFile: null}),
    linked({}, {inputHash: 'b'.repeat(64)}),
    linked({}, {source: 'other'}),
    linked({}, {storyId: '1.2'}),
    linked({}, {changeId: 'story-1-2'}),
    linked({phase: 'archived'}),
    {...data, [archive + marker]: data[active + marker]},
    {...data, [leaf]: 'DENIED'},
    {...data, [active + marker]: 'UNSAFE'},
  ]) {
    const report = await inspect(bad);
    const s = report.stories[0];
    assert.equal(s.linkState, 'unknown');
    assert.deepEqual([s.changeId, s.phase, s.archivePath, s.tasks], [null, null, null, null]);
    assert.ok(s.issues.length);
    assert.deepEqual(report.stories.at(-1), r.stories.at(-1));
  }
  const nested = linked();
  nested[configPath] = nested[configPath].replace('"root":"."', '"root":"sub"');
  for (const p of Object.keys(nested))
    if (p.startsWith('openspec/')) {
      nested['sub/' + p] = nested[p];
      delete nested[p];
    }
  assert.equal((await first(nested)).linkState, 'linked');
});

test('migration verifies the current ticket, unique legacy key, pinned anchor and original marker independently', async () => {
  const original = {statusKey: '1-1-old', storyFile: null, source: 'old.md', hashes: {'old.md': 'd'.repeat(64)}};
  const migrated = {...link, original};
  const data = linked(migrated, {source: original.source});
  const native = {...link, storyFile: null, statusKey: initiative + '#2.1', source: entries(2), changeId: 'story-2-1'};
  data[registry] = register({'1.1': migrated, '2.1': native});
  data[base + '/story-2-1' + marker] = JSON.stringify({
    schemaVersion: 1,
    storyId: '2.1',
    source: native.source,
    inputHash: native.inputHash,
    changeId: native.changeId,
  });
  data[base + '/story-2-1/tasks.md'] = tasks;
  const anchor = ownershipHash(migrated);
  const oldConfig = data[configPath];
  data[configPath] = JSON.stringify({...JSON.parse(oldConfig), migration: {initiative, links: {'1.1': anchor}}});
  data[entries(1)] = data[entries(1)].replace('id=1\n', 'id=1\nv6_key="1-1-old"\n');
  const r = await inspect(data);
  assert.deepEqual(r.issues, []);
  assert.equal(r.stories[0].linkState, 'linked');
  assert.equal(r.stories[4].linkState, 'linked');
  for (const bad of [
    {...data, [configPath]: oldConfig},
    {...data, [configPath]: data[configPath].replace(anchor, 'f'.repeat(64))},
    {...data, [entries(1)]: data[entries(1)].replace('1-1-old', '1-1-new')},
    {...data, [entries(3)]: data[entries(3)] + 'v6_key="1-1-old"\n'},
    {...data, [active + marker]: linked()[active + marker]},
  ]) {
    const result = await inspect(bad);
    assert.equal(result.stories[0].linkState, 'unknown');
    const {dependencyState, blockedBy, issues, ...verified} = result.stories[4];
    assert.equal(dependencyState, 'unknown');
    assert.ok(issues.some((i) => i.chain?.at(-1) === '1.1'));
    assert.deepEqual(
      blockedBy,
      r.stories[4].blockedBy.filter((b) => b.storyId !== '1.1'),
    );
    assert.deepEqual(
      {...verified, dependencyState, blockedBy, issues},
      {...r.stories[4], dependencyState, blockedBy, issues},
    );
  }
});

test('only proven absence is unlinked and registry-only references cannot add rows', async () => {
  const data = project();
  for (const files of [data, {...data, [registry]: register({})}])
    assert.equal((await first(files)).linkState, 'unlinked');
  const claims = JSON.stringify({
    ...JSON.parse(data[configPath]),
    migration: {initiative, links: {'1.1': 'c'.repeat(64)}},
  });
  for (const patch of [
    {[active + marker]: '{}'},
    {[archive + marker]: '{}'},
    {[configPath]: claims},
    {[base]: 'DENIED'},
    {[base + '/archive']: 'DENIED'},
  ] as Files[]) {
    const row = await first({...data, ...patch});
    assert.equal(row.linkState, 'unknown');
    assert.equal(row.changeId, null);
    assert.ok(row.issues.length);
  }
  const orphan = await inspect({...data, [registry]: register({'8.8': {...link, changeId: 'story-8-8'}})});
  assert.equal(orphan.issues[0].storyId, '8.8');
  assert.deepEqual(orphan.stories, (await inspect(data)).stories);
});

test('changed registry, marker and membership invalidate their consumers', async () => {
  for (const target of [registry, active + marker, base, base + '/archive']) {
    const data = linked();
    data[base + '/archive/.keep'] = '';
    const r = await inspect(data, (path) => {
      if (path !== target) return;
      if (path === base) {
        for (const key of Object.keys(data)) if (key.startsWith(active + '/')) delete data[key];
      } else if (path === base + '/archive') data[archive + marker] = '{}';
      else return '2';
    });
    assert.equal(r.availability, 'partial');
    assert.ok(r.issues.some((i) => i.code === 'SOURCE_CHANGED'));
    assert.equal(r.stories[0].linkState, 'unknown');
    assert.equal(r.stories[0].tasks, null);
    if (target !== registry) assert.equal(r.stories[1].linkState, 'unlinked');
  }
  const data = project();
  const r = await inspect(data, (path) => {
    if (path === registry) data[path] = register({});
  });
  assert.ok(
    r.stories.every((row) => row.linkState === 'unknown' && row.issues.some((i) => i.code === 'SOURCE_CHANGED')),
  );
});

test('trusted mixed checklist syntax agrees with the pinned counter', async () => {
  for (const text of [tasks, '* [ X ] ready\n+ [-] waiting\n1. [ ] open', '- []\n- [x]\n- [WIP] ignored']) {
    const {total, completed} = await countArchivedTasks(text);
    assert.deepEqual((await first({...linked(), [checklist]: text})).tasks, {
      total,
      completed,
      remaining: total - completed,
    });
  }
  assert.deepEqual((await first(linked())).tasks, counts);
});

test('missing, unsafe, empty and changed checklist evidence preserves ownership', async () => {
  for (const [value, issue] of [
    [undefined, 'SOURCE_UNREADABLE'],
    ['DENIED', 'SOURCE_UNREADABLE'],
    ['UNSAFE', 'UNSAFE_PATH'],
    ['# No checklist', 'EMPTY_TASKS'],
    ['', 'EMPTY_TASKS'],
    [tasks, 'SOURCE_CHANGED'],
  ] as const) {
    const data = linked();
    if (value === undefined) delete data[checklist];
    else data[checklist] = value;
    const r = await inspect(data, (p) => (p === checklist && value === tasks ? '2' : undefined));
    assert.equal(r.availability, 'partial');
    const row = r.stories[0];
    assert.equal(row.linkState, 'linked');
    assert.equal(row.closure, 'open');
    assert.equal(row.workflowState, 'unknown');
    assert.equal(row.issues[0].code, issue);
    assert.deepEqual(row.tasks, issue === 'EMPTY_TASKS' ? {total: 0, completed: 0, remaining: 0} : null);
  }
  const override = await first({...linked(), [active + '/.openspec.yaml']: 'schema: custom'});
  assert.equal(override.issues[0].code, 'UNSUPPORTED_SCHEMA');
  assert.equal(override.tasks, null);
});

test('raw and active states agree with trusted workflow policy and distinguish unlinked closure from progress', async () => {
  for (const state of [
    'planned',
    'backlog',
    'draft',
    'ready-for-dev',
    'in-review',
    'built',
    'blocked',
    'done',
    'in-progress',
    'dropped',
  ]) {
    for (const text of [null, '- [ ] pending', tasks, '- [X] complete']) {
      const data = text === null ? project() : linked(state === 'planned' ? {storyFile: null} : {});
      if (text !== null) data[checklist] = text;
      if (state === 'planned') delete data[leaf];
      if (state === 'planned' || state === 'backlog') delete data[plan];
      else data[plan] = doc('ticket: 1\nstatus: ' + state);
      const row = await first(data);
      assert.equal(row.bmadStatus, state);
      assert.equal(
        row.workflowState,
        workflowState(
          {
            ...row,
            issues: row.issues.filter((i) => !i.code.startsWith('DEPENDENCY_')),
            epicGates: row.epicGates ?? undefined,
          },
          true,
        ),
        state,
      );
      if (text === null) {
        assert.equal(row.closure, state === 'done' ? 'closed' : 'open');
        assert.equal(row.tasks, null);
      } else if (state === 'done') {
        assert.equal(row.closure, 'unknown');
        assert.equal(row.issues[0].code, 'INCONSISTENT_COMPLETION');
        assert.ok(row.tasks);
      } else if (text !== null && state !== 'dropped') assert.equal(row.closure, 'open');
    }
  }
  for (const phase of ['archiving', 'recovery-required'] as const) {
    const data = linked({phase});
    const before = structuredClone(data);
    const row = await first(data);
    assert.deepEqual([row.phase, row.workflowState, row.closure, row.tasks], [phase, 'attention', 'unknown', null]);
    assert.equal(row.dependencyState, 'unknown');
    assert.equal(row.issues[0].code, 'RECOVERY_REQUIRED');
    assert.deepEqual(data, before);
  }
  const pending = linked({phase: 'creating'});
  const before = structuredClone(pending);
  const row = await first(pending);
  assert.equal(row.workflowState, 'attention');
  assert.equal(row.tasks, null);
  assert.equal(row.dependencyState, 'unknown');
  assert.equal(row.issues[0].code, 'CREATE_INCOMPLETE');
  assert.deepEqual(pending, before);
  const uncertain = await first({...linked(), [plan]: 'DENIED'});
  assert.equal(uncertain.workflowState, 'unknown');
  assert.deepEqual(uncertain.tasks, counts);
});

test('declaration errors cannot erase progress or claim readiness', async () => {
  const data = linked();
  const original = await inspect(data);
  data[leaf] = doc('type: story\nid: 1\nafter: [99]');
  const r = await inspect(data);
  const row = r.stories[0];
  assert.equal(r.availability, 'partial');
  assert.equal(row.workflowState, 'in-progress');
  assert.equal(row.closure, 'open');
  assert.equal(row.dependencyState, 'unknown');
  assert.deepEqual(row.blockedBy, []);
  assert.deepEqual(row.tasks, counts);
  assert.deepEqual(
    row.issues,
    r.issues.filter((i) => i.storyId === '1.1'),
  );
  assert.equal(row.issues[0].code, 'DEPENDENCY_STATE_UNKNOWN');
  assert.equal(r.stories[1].dependencyState, 'unknown');
  assert.deepEqual(r.stories.at(-1), original.stories.at(-1));
});

test('a late orphan affects only its own story', async () => {
  const data = linked();
  const r = await inspect(data, (path) => {
    if (path === base) data[base + '/story-1-2/file'] = 'new';
  });
  assert.equal(r.stories[1].linkState, 'unknown');
  assert.equal(r.stories[1].issues[0].code, 'SOURCE_CHANGED');
  assert.deepEqual(r.stories[0].tasks, counts);
  assert.equal(r.stories[2].linkState, 'unlinked');
});

test('active work blocks a dependent even after every task is checked', async () => {
  for (const body of [tasks, '- [x] checked']) {
    const r = await inspect({...linked(), [checklist]: body});
    assert.equal(r.availability, 'complete');
    assert.equal(r.stories[1].dependencyState, 'blocked');
    assert.deepEqual(r.stories[1].blockedBy, [
      {storyId: '1.1', title: 'First', phase: 'active', bmadStatus: 'in-review', chain: ['1.2', '1.1']},
    ]);
  }
});
