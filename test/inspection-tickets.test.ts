import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Budget, limits, configPath} from '../scripts/inspection/report.ts';
import {put} from './helpers/bmad7.ts';

import {
  initiative,
  index,
  folder,
  metadata,
  files,
  entries,
  plan,
  leaf,
  doc,
  ticket,
  epic,
  project,
  inspect,
  type Files,
} from './helpers/inspection.ts';

test('numeric membership and titles follow the saved index even after a title swap', async () => {
  const data = project();
  for (const [path, value] of Object.entries(data))
    if (path.startsWith(initiative + '/'))
      data[path.replace('initiative-demo', 'initiative-other')] = value.replace('First', 'Other');
  for (const name of ['First', 'Other']) {
    const r = await inspect(data);
    assert.deepEqual(r.issues, []);
    assert.equal(r.availability, 'complete');
    assert.deepEqual(
      r.epics.map((e) => e.epicId),
      ['1', '2', '3', '10'],
    );
    assert.deepEqual(r.epics[0].storyIds, ['1.1', '1.2', '1.3', '1.10']);
    assert.deepEqual(r.epics.at(-1), {
      epicId: '10',
      epicSlug: 'epic-10',
      title: 'Epic 10',
      bmadStatus: null,
      storyIds: [],
    });
    assert.deepEqual(
      r.stories.map((s) => s.storyId),
      ['1.1', '1.2', '1.3', '1.10', '2.1', '3.1'],
    );
    assert.equal(r.stories[0].title, name);
    assert.deepEqual(r.stories[0].ticket, {
      initiative,
      epicSlug: 'epic-1',
      entryId: '1',
      index: entries(1),
      leaf,
      plan,
      planStatus: 'in-review',
    });
    assert.deepEqual(
      r.stories.slice(0, 4).map((s) => s.bmadStatus),
      ['in-review', 'built', 'backlog', 'planned'],
    );
    assert.ok(
      r.stories.every(
        (s) =>
          s.closure === 'open' &&
          ['in-progress', 'not-started'].includes(s.workflowState) &&
          s.linkState === 'unlinked' &&
          s.dependencyState === (['1.2', '2.1'].includes(s.storyId) ? 'blocked' : 'ready') &&
          s.tasks === null,
      ),
    );
    const other = leaf.replace('initiative-demo', 'initiative-other');
    [data[leaf], data[other]] = [data[other], data[leaf]];
  }
});

test('passive resolution agrees with pinned Method on a trusted copy', async (t) => {
  const data = project(),
    r = await inspect(data);
  const root = mkdtempSync(join(tmpdir(), 'method-inspection-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  for (const [path, body] of Object.entries(data)) if (path.startsWith(initiative + '/')) await put(root, path, body);
  const reference = JSON.parse(
    execFileSync('python3', ['-B', 'assets/bmad7-graph.py', process.cwd(), join(root, initiative), '--find-all'], {
      encoding: 'utf8',
    }),
  );
  assert.equal(Object.keys(reference).length, r.stories.length);
  for (const story of r.stories) {
    const ref = reference[story.storyId];
    assert.equal(story.title, ref.title);
    assert.equal(story.bmadStatus, ref.status || ref.state);
    const all: string[] = [...ref.after, ...(ref.gated_by ?? [])].map((v) =>
      typeof v === 'number' ? story.epicId + '.' + v : v,
    );
    assert.deepEqual(
      story.dependsOn,
      all.filter((v) => !v.startsWith('epic-')),
    );
    assert.deepEqual(
      story.epicGates,
      all.filter((v) => v.startsWith('epic-')),
    );
  }
  for (const [refs, code] of [
    ['[1, story-a]', 'DEPENDENCY_DUPLICATE'],
    ['[3]', 'DEPENDENCY_STATE_UNKNOWN'],
  ]) {
    const path = files(1) + '/story-b.md';
    data[path] = doc('type: story\nid: 2\nafter: ' + refs);
    await put(root, path, data[path]);
    const pinned = JSON.parse(
      execFileSync('python3', ['-B', 'assets/bmad7-graph.py', process.cwd(), join(root, initiative), '--find-all'], {
        encoding: 'utf8',
      }),
    )['1.2'];
    assert.deepEqual(pinned.after, refs === '[3]' ? [3] : [1]);
    assert.equal(!!pinned.drift, refs === '[3]');
    const row = (await inspect(data)).stories[1];
    assert.equal(row.dependsOn, null);
    assert.equal(row.issues[0].code, code);
    assert.deepEqual(
      row.blockedBy.map((b) => b.storyId),
      refs === '[3]' ? [] : ['1.1'],
    );
  }
});

test('ambiguous identities cannot win and unrelated indexed tickets survive', async () => {
  const data = project();
  data[index] += epic(4).replace('epic-4', 'epic-2');
  data[entries(1)] += ticket(10);
  const r = await inspect(data);
  assert.equal(r.availability, 'partial');
  assert.deepEqual(
    r.stories.map((s) => s.storyId),
    ['1.1', '1.2', '1.3', '3.1'],
  );
  assert.ok(r.issues.some((i) => i.path === index));
  assert.ok(r.issues.some((i) => i.path === entries(1)));
});

test('damaged plans, conflicting leaves and orphans preserve verified facts', async () => {
  const known = await inspect(project());
  for (const [path, value] of [
    [plan, 'DENIED'],
    [files(1) + '/other.md', doc('ticket: 1\nstatus: done')],
    [plan, doc('ticket: 1\nstatus: invented')],
    [plan, '---\nticket: 1'],
  ]) {
    const data = project();
    data[path] = value;
    const r = await inspect(data);
    assert.equal(r.availability, 'partial');
    const first = r.stories[0];
    assert.equal(first.ticket.leaf, leaf);
    assert.equal(first.bmadStatus, null);
    assert.equal(first.ticket.planStatus, null);
    assert.ok(first.issues.length);
    assert.deepEqual(r.stories.at(-1), known.stories.at(-1));
    data[index] = 'corrupt';
    const lost = await inspect(data);
    assert.equal(lost.availability, 'unavailable');
    assert.deepEqual([lost.stories, lost.epics], [[], []]);
  }
  const conflict = await inspect({...project(), [files(1) + '/duplicate.md']: doc('id: 1\ntype: story')});
  assert.equal(conflict.stories[0].ticket.leaf, null);
  assert.equal(conflict.stories[0].ticket.plan, null);
  const orphan = await inspect({...project(), [files(1) + '/orphan.md']: doc('ticket: 999\nstatus: done')});
  assert.deepEqual(orphan.stories, known.stories);
  assert.equal(orphan.availability, 'partial');
});

test('resolve targets before comparison, separate gates and count graph work', async () => {
  const data = project();
  data[index] += 'after=[{epic=1, needs="order only"}]\n';
  data[files(1) + '/story-b.md'] = doc('type: story\nid: 2\nafter: [story-a]');
  const r = await inspect(data);
  assert.deepEqual(r.stories[1].dependsOn, ['1.1']);
  assert.deepEqual(r.stories[2].dependsOn, []);
  assert.deepEqual(r.stories.at(-1)?.epicGates, []);
  assert.deepEqual(r.stories[4].dependsOn, ['1.3']);
  assert.deepEqual(r.stories[4].epicGates, ['epic-1', 'epic-3']);
  for (const refs of ['[3]', '[1, story-a]', '["1"]', '[99]', '[unknown]']) {
    const bad = await inspect({...data, [files(1) + '/story-b.md']: doc('type: story\nid: 2\nafter: ' + refs)});
    const row = bad.stories[1];
    assert.equal(row.dependsOn, null);
    assert.ok(row.issues.length);
    assert.equal(row.bmadStatus, 'built');
    if (refs === '[3]') assert.deepEqual(row.epicGates, []);
  }
  const missing = await inspect({...data, [metadata(2)]: doc('type: epic\nafter: [epic-missing]')});
  assert.equal(missing.stories[4].epicGates, null);
  assert.deepEqual(missing.stories[4].dependsOn, ['1.3']);
  const budget = new Budget();
  budget.charge('graph', limits.graph);
  assert.equal((await inspect(data, undefined, budget)).issues[0].code, 'LIMIT_EXCEEDED');
});

test('changed observations invalidate their consumers before emission', async () => {
  for (const changed of [plan, files(1), metadata(2), entries(1), index, configPath]) {
    const data = project();
    const r = await inspect(data, (path) => {
      if (path !== changed) return;
      if (path === files(1)) data[path + '/new-plan.md'] = doc('ticket: 10\nstatus: done');
      else return '2';
    });
    assert.ok(r.issues.some((i) => i.code === 'SOURCE_CHANGED'));
    if (changed === index || changed === configPath) {
      assert.equal(r.availability, 'unavailable');
      assert.deepEqual(r.stories, []);
      continue;
    }
    assert.equal(r.availability, 'partial');
    assert.deepEqual(r.stories.at(-1), (await inspect(project())).stories.at(-1));
    if (changed === plan || changed === files(1))
      assert.equal(r.stories.find((s) => s.storyId === (changed === plan ? '1.1' : '1.10'))?.bmadStatus, null);
    const dependent = r.stories.find((s) => s.storyId === '2.1')!;
    if (changed === entries(1)) {
      assert.equal(dependent.dependsOn, null);
      assert.ok(dependent.issues.some((i) => i.code === 'SOURCE_CHANGED'));
    }
    if (changed === metadata(2)) assert.equal(dependent.epicGates, null);
  }
  const lost = await inspect(project(), (p) => (p.endsWith('/tickets/tickets.toml') && p !== index ? '2' : undefined));
  assert.equal(lost.availability, 'unavailable');
  assert.deepEqual(lost.epics, []);
});

const registry = '.mad-openspec/registry.json';
test('registry corruption preserves verified tickets and never proves absence', async () => {
  for (const body of [
    '{',
    '{"schemaVersion":1,"stories":{},"stories":{}}',
    '{"schemaVersion":1,"stories":{"1.1":{}}}',
    'DENIED',
  ]) {
    const data = {...project(), [registry]: body};
    const r = await inspect(data);
    const code = body === 'DENIED' ? 'SOURCE_UNREADABLE' : 'INVALID_REGISTRY';
    assert.equal(r.availability, 'partial');
    assert.equal(r.stories.length, 6);
    assert.equal(r.stories[0].bmadStatus, 'in-review');
    for (const row of r.stories) {
      assert.equal(row.linkState, 'unknown');
      assert.equal(row.changeId, null);
      assert.equal(row.tasks, null);
      assert.equal(row.issues[0].code, code);
    }
    const empty = await inspect({...data, [index]: ''});
    assert.equal(empty.availability, 'unavailable');
    assert.equal(empty.issues[0].code, code);
  }
  for (const data of [
    {...project(), [registry]: '{"schemaVersion":2,"stories":{}}'},
    {...project(), [registry]: '{}', [configPath]: 'DENIED'},
  ])
    assert.equal((await inspect(data)).availability, 'unavailable');
});
