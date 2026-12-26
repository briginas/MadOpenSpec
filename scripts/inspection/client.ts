import assert from 'node:assert/strict';
import type {Report, Issue} from './report.ts';

function issues(list: Issue[]) {
  assert.ok(Array.isArray(list));
  for (const i of list) {
    assert.ok(typeof i.code === 'string' && typeof i.message === 'string');
    if (i.path !== undefined) relative(i.path);
    if (i.storyId !== undefined) assert.equal(typeof i.storyId, 'string');
    if (i.chain !== undefined) assert.ok(Array.isArray(i.chain) && i.chain.every((id) => typeof id === 'string'));
  }
}
function relative(path: string) {
  assert.ok(
    typeof path === 'string' &&
      path.split('/').every((part) => part && part !== '.' && part !== '..' && !part.includes('\\')),
  );
}
// Consumer-side checks are independent of the producer and accept additional fields.
export function decode(text: string, exit: number) {
  const r: Report = JSON.parse(text);
  assert.equal(r.kind, 'initiative-inspection');
  assert.equal(r.schemaVersion, 1);
  assert.ok(['complete', 'not-connected', 'unavailable', 'partial'].includes(r.availability));
  assert.equal(exit, ['complete', 'not-connected'].includes(r.availability) ? 0 : 1);
  for (const input of [r.inputs.connection, r.inputs.initiative, r.inputs.backlog]) {
    assert.ok(['present', 'missing', 'unknown', 'ambiguous', 'invalid'].includes(input.state));
    assert.ok(input.path === null || (typeof input.path === 'string' && !input.path.startsWith('/')));
  }
  for (const list of [r.stories, r.epics, r.issues]) assert.ok(Array.isArray(list));
  assert.equal(r.issues.length > 0, exit === 1);
  if (r.availability === 'partial') assert.ok(r.stories.length);
  if (['not-connected', 'unavailable'].includes(r.availability)) assert.equal(r.stories.length + r.epics.length, 0);
  issues(r.issues);
  for (const e of r.epics) {
    assert.equal(typeof e.epicId, 'string');
    assert.equal(typeof e.epicSlug, 'string');
    assert.ok(Array.isArray(e.storyIds) && e.storyIds.every((id) => typeof id === 'string'));
    for (const field of [e.title, e.bmadStatus]) assert.ok(field === null || typeof field === 'string');
  }
  for (const s of r.stories) {
    issues(s.issues);
    if (exit === 0) assert.equal(s.issues.length, 0);
    for (const field of [s.storyId, s.epicId, s.ticket.entryId, s.ticket.epicSlug, s.ticket.initiative])
      assert.equal(typeof field, 'string');
    assert.match(s.storyId, /^[1-9]\d*\.[1-9]\d*$/);
    for (const path of [s.ticket.index, s.ticket.plan, s.ticket.leaf, s.archivePath]) if (path !== null) relative(path);
    assert.ok(r.epics.find((e) => e.epicId === s.epicId)?.storyIds.includes(s.storyId));
    assert.equal(s.ticket.initiative, r.inputs.initiative.path);
    assert.equal(s.storyId, s.epicId + '.' + s.ticket.entryId);
    assert.equal(s.ticket.epicSlug, r.epics.find((e) => e.epicId === s.epicId)?.epicSlug);
    assert.equal(s.ticket.index, s.ticket.initiative + '/tickets/' + s.ticket.epicSlug + '/tickets/tickets.toml');
    for (const list of [s.dependsOn, s.epicGates])
      assert.ok(list === null || (Array.isArray(list) && list.every((v) => typeof v === 'string')));
    assert.ok(['linked', 'unlinked', 'unknown'].includes(s.linkState));
    assert.ok(['open', 'closed', 'unknown'].includes(s.closure));
    assert.ok(
      ['prepared', 'not-started', 'in-progress', 'tasks-complete', 'attention', 'done', 'unknown'].includes(
        s.workflowState,
      ),
    );
    if (s.linkState === 'linked') {
      assert.equal(s.changeId, 'story-' + s.storyId.replace('.', '-'));
      assert.ok(['creating', 'active', 'archiving', 'archived', 'recovery-required', 'closed'].includes(s.phase!));
    } else assert.deepEqual([s.changeId, s.phase, s.archivePath, s.tasks], [null, null, null, null]);
    if (s.linkState === 'unknown') assert.equal(s.closure, 'unknown');
    if (s.closure === 'closed') {
      assert.equal(s.bmadStatus, 'done');
      assert.equal(s.ticket.planStatus, 'done');
      assert.equal(s.workflowState, 'done');
      if (s.linkState === 'linked') {
        assert.equal(s.phase, 'closed');
        assert.ok(s.archivePath && s.tasks?.total && !s.tasks.remaining);
      }
    }
    if (s.phase === 'archived' && s.closure === 'open') {
      assert.equal(s.workflowState, 'attention');
      assert.ok(s.issues.some((i) => i.code === 'BMAD_UPDATE_PENDING'));
      assert.ok(s.tasks?.total && !s.tasks.remaining);
      assert.equal(exit, 1);
    }
    if (s.tasks !== null) {
      const {total, completed, remaining} = s.tasks;
      assert.ok([total, completed, remaining].every((n) => Number.isSafeInteger(n) && n >= 0));
      assert.equal(remaining, total - completed);
    }
    assert.ok(Array.isArray(s.blockedBy));
    assert.ok(['ready', 'unknown', 'invalid', 'blocked'].includes(s.dependencyState));
    for (const v of [
      s.title,
      s.bmadStatus,
      s.ticket.leaf,
      s.ticket.plan,
      s.ticket.planStatus,
      s.changeId,
      s.archivePath,
      s.phase,
    ])
      assert.ok(v === null || typeof v === 'string');
    if (s.dependencyState === 'ready' || s.dependencyState === 'blocked') {
      assert.ok(s.dependsOn && s.epicGates);
      assert.equal(s.blockedBy.length > 0, s.dependencyState === 'blocked');
    }
    for (const b of s.blockedBy) {
      assert.ok(Array.isArray(b.chain) && b.chain.length >= 2 && b.chain.every((id) => typeof id === 'string'));
      assert.equal(b.chain[0], s.storyId);
      assert.equal(b.chain.at(-1), b.storyId);
      assert.equal(typeof b.storyId, 'string');
      if (b.storyId.startsWith('epic-')) {
        assert.equal(b.type, 'epic');
        assert.equal(b.phase, null);
      } else assert.match(b.storyId, /^[1-9]\d*\.[1-9]\d*$/);
      for (const field of [b.title, b.bmadStatus, b.phase]) assert.ok(field === null || typeof field === 'string');
    }
  }
  return r;
}

// Keep history in the caller, keyed by its trusted project identity.
export function refresh(
  project: string,
  previous: {project: string; report: Report} | undefined,
  stdout: Uint8Array,
  exit: number | null,
) {
  const stale = previous?.project === project ? previous.report : null;
  try {
    assert.ok(exit === 0 || exit === 1);
    const report = decode(new TextDecoder('utf-8', {fatal: true}).decode(stdout), exit);
    if (report.availability === 'unavailable')
      return {state: 'unavailable', current: null, stale, issues: report.issues};
    return {
      state: report.availability,
      current: report.availability === 'not-connected' ? null : report,
      stale: null,
      issues: report.issues,
    };
  } catch {
    return {state: 'transport-failure', current: null, stale, issues: []};
  }
}
