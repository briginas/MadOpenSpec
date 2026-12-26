import test from 'node:test';
import assert from 'node:assert/strict';
import {Budget, limits, configPath, fail} from '../scripts/inspection/report.ts';
import {
  doc,
  ticket,
  epic,
  entries,
  project,
  metadata,
  files,
  index,
  inspect,
  initiative,
  type Files,
} from './helpers/inspection.ts';

function graph(...rows: string[]) {
  const data = project();
  for (const name of Object.keys(data)) if (name.startsWith(initiative + '/tickets/')) delete data[name];
  data[index] = '';
  rows.forEach((text, i) => {
    const id = i + 1;
    data[index] += epic(id);
    data[metadata(id)] = doc('type: epic\nstatus: done');
    data[entries(id)] = text;
  });
  return data;
}
function close(data: Files, epic: number, id: number) {
  data[files(epic) + '/story-' + id + '-plan.md'] = doc('ticket: ' + id + '\nstatus: done');
}

test('verified targets survive a disputed declaration without following disputed edges', async () => {
  const data = graph(ticket(1) + ticket(2) + ticket(3, [1, 2]) + ticket(4));
  data[files(1) + '/story-third.md'] = doc('type: story\nid: 3\nafter: [1,4]');
  const row = (await inspect(data)).stories[2];
  assert.equal(row.dependencyState, 'unknown');
  assert.equal(row.dependsOn, null);
  assert.deepEqual(row.epicGates, []);
  assert.deepEqual(
    row.blockedBy.map((b) => b.storyId),
    ['1.1'],
  );
});

test('proven missing and self references differ from lost, duplicate or unverified targets', async () => {
  const data = graph(ticket(1, [1]) + ticket(2, [3]) + ticket(4, [2]) + ticket(5), ticket(1, ['1.3']));
  const r = await inspect(data);
  assert.equal(r.availability, 'partial');
  assert.deepEqual(
    r.stories.map((s) => s.dependencyState),
    ['invalid', 'invalid', 'invalid', 'ready', 'invalid'],
  );
  assert.deepEqual(r.stories[0].blockedBy, []);
  assert.equal(r.stories[0].issues[0].code, 'DEPENDENCY_SELF_REFERENCE');
  assert.deepEqual(r.stories[1].issues[0].chain, ['1.2', '1.3']);
  for (const source of ['DENIED', 'broken', ticket(3) + ticket(3)]) {
    data[entries(1)] = source;
    const dependent = (await inspect(data)).stories.at(-1)!;
    assert.equal(dependent.dependencyState, 'unknown');
    assert.equal(dependent.dependsOn, null);
    assert.deepEqual(dependent.blockedBy, []);
  }
});

test('an inherited gate requires its members, their upstream work and the epic itself', async () => {
  const data = graph(ticket(1, ['2.1']), ticket(1), ticket(1));
  data[metadata(3)] = doc('type: epic\nafter: [epic-1]');
  data[metadata(1)] = doc('type: epic');
  close(data, 1, 1);
  const dependent = async () => (await inspect(data)).stories.at(-1)!;
  const row = await dependent();
  assert.deepEqual(row.blockedBy, [
    {
      type: 'epic',
      storyId: 'epic-1',
      bmadStatus: 'in-progress',
      phase: null,
      title: 'Epic 1',
      chain: ['3.1', 'epic-1'],
    },
    {storyId: '2.1', bmadStatus: 'planned', title: 'Title 1', phase: null, chain: ['3.1', 'epic-1', '1.1', '2.1']},
  ]);
  data[metadata(1)] = doc('type: epic\nstatus: done');
  assert.equal((await dependent()).blockedBy.length, 1);
  close(data, 2, 1);
  assert.equal((await dependent()).dependencyState, 'ready');
  data[entries(1)] += ticket(2);
  assert.equal((await dependent()).blockedBy[0].storyId, '1.2');
  data[entries(1)] += ticket(2);
  assert.equal((await dependent()).dependencyState, 'unknown');
});

test('empty epic gates still depend on their declarations and require verified metadata', async () => {
  const data = graph('', ticket(1), ticket(1, ['epic-1']));
  data[metadata(1)] = doc('type: epic\nstatus: done\nafter: ["2.1"]');
  assert.deepEqual((await inspect(data)).stories[1].blockedBy[0].chain, ['3.1', 'epic-1', '2.1']);
  delete data[entries(1)];
  delete data[metadata(1)];
  assert.equal((await inspect(data)).stories[1].dependencyState, 'unknown');
});

test('mixed graph precedence and closed gate cycle witness are independent of traversal order', async () => {
  for (const refs of [
    [2, 3, 4],
    [4, 3, 2],
  ]) {
    const data = graph(
      ticket(1, refs) + ticket(2, ['epic-2']) + ticket(3, ['?']) + ticket(4) + ticket(5),
      ticket(1, ['1.2']),
    );
    close(data, 1, 2);
    close(data, 1, 3);
    close(data, 2, 1);
    const r = await inspect(data);
    const row = r.stories[0];
    assert.equal(row.dependencyState, 'invalid');
    assert.equal(r.stories[4].dependencyState, 'ready');
    assert.deepEqual(row.issues.find((i) => i.code === 'DEPENDENCY_CYCLE')?.chain, ['1.2', 'epic-2', '2.1', '1.2']);
    assert.deepEqual(
      row.blockedBy.map((b) => b.storyId),
      ['1.4'],
    );
    data[entries(2)] = ticket(1);
    assert.equal((await inspect(data)).stories[0].dependencyState, 'unknown');
    data[entries(1)] = data[entries(1)].replace('["?"]', '[]');
    assert.equal((await inspect(data)).stories[0].dependencyState, 'blocked');
    close(data, 1, 4);
    assert.equal((await inspect(data)).stories[0].dependencyState, 'ready');
  }
});

test('one shortest route per blocker with deterministic numeric tie breaking', async () => {
  for (const refs of [
    [10, 2],
    [2, 10],
  ]) {
    const data = graph(ticket(1) + ticket(2, [1]) + ticket(10, [1]) + ticket(11, refs));
    close(data, 1, 2);
    close(data, 1, 10);
    const blockers = async () => (await inspect(data)).stories.at(-1)!.blockedBy.map((b) => b.chain);
    assert.deepEqual(await blockers(), [['1.11', '1.2', '1.1']]);
    data[entries(1)] += ticket(12, [10, 1, 2]);
    assert.deepEqual(await blockers(), [['1.12', '1.1']]);
  }
});

test('deep traversal, dense edges and repeated long titles exhaust budgets without partial results', async () => {
  for (const rows of [
    Array.from({length: 300}, (_, i) => ticket(i + 1, i ? [i] : [])),
    Array.from({length: 85}, (_, i) =>
      ticket(
        i + 1,
        Array.from({length: i}, (_, j) => j + 1),
      ),
    ),
    [ticket(1).replace('Title 1', 'Ж'.repeat(100000)), ...Array.from({length: 24}, (_, i) => ticket(i + 2, [1]))],
  ]) {
    const r = await inspect(graph(rows.join('')));
    assert.equal(r.availability, 'unavailable');
    assert.equal(r.issues[0].code, 'LIMIT_EXCEEDED');
    assert.deepEqual([r.stories, r.epics], [[], []]);
  }
  for (const key of ['graph', 'output'] as const) {
    const budget = new Budget();
    budget.charge(key, limits[key]);
    assert.throws(() => budget.charge(key, 1), {code: 'LIMIT_EXCEEDED'});
  }
});

test('plan or index drift reaches dependents through closed intermediates, then a retry starts clean', async () => {
  const base = () => graph(ticket(1), ticket(1, ['1.1']), ticket(1, ['2.1']), ticket(1));
  for (const path of [files(1), entries(1), files(1) + '/story-1-plan.md']) {
    const data = base();
    close(data, 2, 1);
    if (path !== files(1)) close(data, 1, 1);
    const before = await inspect(data);
    assert.equal(before.stories[2].dependencyState, path === files(1) ? 'blocked' : 'ready');
    const r = await inspect(data, (p) => {
      if (p !== path) return;
      if (p === files(1)) close(data, 1, 1);
      else return '2';
    });
    assert.equal(r.availability, 'partial');
    const affected = r.stories.find((s) => s.storyId === '3.1')!;
    assert.equal(affected.dependencyState, 'unknown');
    assert.ok(affected.issues.some((i) => i.code === 'SOURCE_CHANGED' && i.path === path));
    assert.deepEqual(affected.blockedBy, []);
    assert.deepEqual(r.stories.at(-1), before.stories.at(-1));
    const retry = await inspect(data);
    assert.equal(retry.stories[2].dependencyState, 'ready');
    assert.deepEqual(retry.issues, []);
  }
});

test('loss of selection or reader during recheck discards every row, then a new selection replaces it', async () => {
  const data = graph(ticket(1) + ticket(2, [1]));
  for (const target of [configPath, index, '.mad-openspec/migration/pending.json', '_bmad/config.toml', 'reader']) {
    const r = await inspect(data, (p) => {
      if (p === configPath && target === 'reader') fail('READER_UNAVAILABLE');
      if (p === target) {
        if (p.endsWith('pending.json')) data[p] = '{}';
        return 'replaced';
      }
    });
    delete data['.mad-openspec/migration/pending.json'];
    assert.equal(r.availability, 'unavailable');
    assert.equal(r.issues[0].code, target === 'reader' ? 'READER_UNAVAILABLE' : 'SOURCE_CHANGED');
    assert.deepEqual([r.epics, r.stories], [[], []]);
  }
  assert.equal((await inspect(data)).stories[1].dependencyState, 'blocked');
  const next = graph(ticket(1) + ticket(2));
  for (const [p, body] of Object.entries(next))
    data[p.replace(initiative, 'out/initiative-new')] = body.replace(initiative, 'out/initiative-new');
  const retry = await inspect(data);
  assert.equal(retry.stories[1].ticket.initiative, 'out/initiative-new');
  assert.equal(retry.stories[1].dependencyState, 'ready');
  assert.deepEqual(retry.stories[1].blockedBy, []);
  assert.deepEqual(retry.issues, []);
});

test('trusted targeted checks agree on reachability through done stories and shorter direct paths', async (t) => {
  const {configuredFixture} = await import('./helpers/project.ts');
  const {tree, ticket: referenceTicket} = await import('./helpers/bmad7.ts');
  const {checkDependencies} = await import('../src/dependencies.ts');
  const f = await configuredFixture(t);
  for (const refs of [['1.2'], ['1.2', '1.1']]) {
    const data = graph(ticket(1) + ticket(2, [1]), ticket(1, refs));
    close(data, 1, 2);
    await tree(f.root, [referenceTicket('1.1'), referenceTicket('1.2', 'done', [1]), referenceTicket('2.1', '', refs)]);
    const expected = await checkDependencies(f.project, '2.1');
    const actual = (await inspect(data)).stories[2];
    assert.equal(actual.dependencyState, expected.dependencyState);
    assert.deepEqual(
      actual.blockedBy.map((b) => b.chain),
      expected.blockedBy.map((b) => b.chain),
    );
  }
});
