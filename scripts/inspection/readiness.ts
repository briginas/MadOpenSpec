import type {Graph, Problem} from './declarations.ts';
import {diagnostics, type Budget, type Report, type Story} from './report.ts';

function order(a: string, b: string) {
  const epicA = a.startsWith('epic-'),
    epicB = b.startsWith('epic-');
  if (epicA || epicB) return epicA === epicB ? (a < b ? -1 : a > b ? 1 : 0) : epicA ? 1 : -1;
  const [x, y] = a.split('.'),
    [u, v] = b.split('.');
  return Number(x) - Number(u) || Number(y) - Number(v);
}

// Back edges give closed witnesses. Every member of a cycle can reach
// the witness, so the subsequent breadth-first pass also covers its callers.
function cycles(graph: Graph, budget: Budget) {
  const done = new Set<string>();
  const active = new Map<string, number>();
  const stack: {id: string; next: number}[] = [];
  function enter(id: string) {
    active.set(id, stack.length);
    stack.push({id, next: 0});
  }
  for (const id of graph.keys()) {
    if (done.has(id)) continue;
    enter(id);
    while (stack.length) {
      budget.charge('graph', 1);
      const top = stack.at(-1)!;
      const node = graph.get(top.id)!;
      const next = node.edges[top.next++];
      if (next === undefined) {
        done.add(top.id);
        active.delete(top.id);
        stack.pop();
        continue;
      }
      if (done.has(next)) continue;
      const start = active.get(next);
      if (start === undefined) enter(next);
      else {
        budget.charge('graph', stack.length - start + 1);
        const chain = stack
          .slice(start)
          .map((f) => f.id)
          .concat(next);
        const row = node.row;
        node.problems.push({
          code: next === top.id ? 'DEPENDENCY_SELF_REFERENCE' : 'DEPENDENCY_CYCLE',
          path: 'ticket' in row ? row.ticket.index : undefined,
          chain,
        });
      }
    }
  }
}

export function readiness(graph: Graph, result: Report, budget: Budget) {
  // Snapshot local issues first. Never propagate diagnostics already
  // derived for an earlier root as if they were fresh source evidence.
  for (const node of graph.values()) {
    const {row, edges} = node;
    budget.charge('graph', edges.length + 1);
    edges.sort(order);
    if ('storyId' in row) {
      for (const issue of row.issues) {
        if (issue.code !== 'BMAD_UPDATE_PENDING') node.problems.push(issue);
      }
    }
  }
  cycles(graph, budget);
  for (const story of result.stories) evaluate(story);

  function evaluate(story: Story) {
    const root = story.storyId;
    const queue = [root];
    const parent = new Map<string, string | null>([[root, null]]);
    function chain(id: string) {
      const ids: string[] = [];
      for (let current: string | null = id; current; current = parent.get(current)!) {
        budget.charge('graph', 1);
        ids.push(current);
      }
      return ids.reverse();
    }
    const seen = new Set(story.issues.map((i) => JSON.stringify([i.code, i.path, i.chain])));
    let invalid = false,
      uncertain = story.phase === 'archived';
    function problem(id: string, p: Problem) {
      const {code, path} = p;
      budget.charge('graph', 1);
      if (code === 'DEPENDENCY_CYCLE' || code === 'DEPENDENCY_SELF_REFERENCE' || code === 'DEPENDENCY_STORY_MISSING')
        invalid = true;
      else uncertain = true;
      if (id === root && 'message' in p) return;
      const route = p.chain ?? (id === root ? undefined : chain(id));
      if (p.chain) budget.charge('graph', p.chain.length);
      const issue = {
        code,
        message: diagnostics[code],
        storyId: root,
        ...(path && {path}),
        ...(route && {chain: route}),
      };
      const key = JSON.stringify([code, path, route]);
      if (seen.has(key)) return;
      seen.add(key);
      budget.charge('output', 2 * Buffer.byteLength(JSON.stringify(issue)));
      result.issues.push(issue);
      story.issues.push(issue);
    }
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i];
      const {row, edges, problems} = graph.get(id)!;
      budget.charge('graph', 1 + edges.length);
      for (const p of problems) problem(id, p);
      const epic = 'storyIds' in row;
      const closure = epic
        ? !row.bmadStatus
          ? 'unknown'
          : row.bmadStatus === 'done'
            ? 'closed'
            : 'open'
        : row.closure;
      if (closure === 'unknown') {
        uncertain = true;
        if (!problems.length) problem(id, {code: 'DEPENDENCY_STATE_UNKNOWN'});
      }
      if (id !== root && closure === 'open') {
        const blocker = {
          ...(epic && {type: 'epic' as const}),
          storyId: id,
          title: row.title,
          bmadStatus: row.bmadStatus,
          phase: epic ? null : row.phase,
          chain: chain(id),
        };
        budget.charge('output', Buffer.byteLength(JSON.stringify(blocker)));
        story.blockedBy.push(blocker);
      }
      for (const next of edges)
        if (!parent.has(next)) {
          parent.set(next, id);
          queue.push(next);
        }
    }
    story.dependencyState = invalid ? 'invalid' : uncertain ? 'unknown' : story.blockedBy.length ? 'blocked' : 'ready';
  }
}
