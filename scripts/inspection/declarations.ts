import type {Source, Table} from './evidence.ts';
import type {Budget, Code, Epic, Story} from './report.ts';
import type {Group} from './tickets.ts';

export type Problem = {path?: string; code: Code; chain?: string[]};
export type Vertex = {
  row: Epic | Story;
  edges: string[];
  problems: Problem[];
};
export type Graph = Map<string, Vertex>;
type Targets = {ids: Set<string>; missing: Set<string>; problems: Problem[]};
const empty = (): Targets => ({ids: new Set(), missing: new Set(), problems: []});

function uncertainty(source: Source<unknown>): Problem {
  return {path: source.path, code: source.error ?? 'DEPENDENCY_STATE_UNKNOWN'};
}

// A failed lookup proves absence only if the corresponding index is complete.
function membership({folder, tickets}: Group) {
  const {directory, listing, index} = folder;
  if (!directory.value) return uncertainty(directory);
  if (listing?.error) return uncertainty(listing);
  if (!index) return;
  const rows = index.value?.entry ?? [];
  if (
    !index.value ||
    !Array.isArray(rows) ||
    rows.length !== tickets.size ||
    Object.keys(index.value).some((k) => !['entry', 'next_id'].includes(k))
  )
    return uncertainty(index);
}

export function resolveDeclarations(groups: Map<string, Group>, budget: Budget, backlog: Source<unknown>) {
  const graph: Graph = new Map();
  const slugs = new Map([...groups.values()].map((g) => [g.folder.epic.epicSlug, g]));
  const gaps = new Map([...groups.values()].map((g) => [g, membership(g)]));
  for (const group of groups.values()) {
    const {folder, tickets} = group;
    const {epic, metadata} = folder;
    const filenames = new Map<string, string>();
    for (const {story} of tickets.values()) {
      const file = story.ticket.leaf?.split('/').at(-1);
      if (file) {
        filenames.set(file, story.storyId);
        filenames.set(file.slice(0, -3), story.storyId);
      }
    }

    function resolve(source: Source<Table>, sibling: boolean) {
      const direct = empty(),
        gates = empty();
      const sets = {direct, gates};
      const refs = source.value?.after;
      if (source.error || !source.value || (refs !== undefined && !Array.isArray(refs))) {
        direct.problems.push(uncertainty(source));
        gates.problems.push(uncertainty(source));
        return sets;
      }
      for (const ref of refs ?? []) {
        budget.charge('graph', 1);
        let id: string;
        let list = direct;
        if (sibling && typeof ref === 'number' && ref > 0) id = epic.epicId + '.' + ref;
        else if (sibling && typeof ref === 'string' && filenames.has(ref)) id = filenames.get(ref)!;
        else if (
          typeof ref === 'string' &&
          /^[1-9]\d*\.[1-9]\d*$/.test(ref) &&
          ref.split('.').every((n) => Number.isSafeInteger(Number(n)))
        )
          id = ref;
        else if (typeof ref === 'string' && /^epic-[a-zA-Z0-9._-]+$/.test(ref)) {
          list = gates;
          id = ref;
        } else {
          direct.problems.push(uncertainty(source));
          if (typeof ref !== 'string' || !/^(story|bug|spike)-/.test(ref)) gates.problems.push(uncertainty(source));
          continue;
        }
        const [epicId, entryId] = id.split('.');
        const target = list === gates ? slugs.get(id) : groups.get(epicId);
        if (!target || (list === direct && !target.tickets.has(entryId))) {
          const gap = target ? gaps.get(target) : backlog.error && uncertainty(backlog);
          if (gap) list.problems.push(gap);
          else list.missing.add(id);
        } else if (list === gates && !target.folder.epic.bmadStatus) {
          list.problems.push(uncertainty(target.folder.metadata ?? target.folder.directory));
        } else if (list.ids.has(id)) list.problems.push({path: source.path, code: 'DEPENDENCY_DUPLICATE'});
        else list.ids.add(id);
      }
      return sets;
    }

    const inherited = resolve(
      epic.bmadStatus
        ? metadata!
        : {path: metadata?.path ?? folder.directory.path, error: metadata?.error ?? folder.directory.error},
      false,
    );
    const gate: Vertex = {row: epic, edges: [...epic.storyIds], problems: []};
    graph.set(epic.epicSlug, gate);
    const gap = gaps.get(group);
    if (gap) gate.problems.push(gap);
    for (const set of Object.values(inherited)) {
      gate.edges.push(...set.ids);
      gate.problems.push(...set.problems);
      for (const id of set.missing)
        gate.problems.push({path: metadata!.path, code: 'DEPENDENCY_STORY_MISSING', chain: [epic.epicSlug, id]});
    }

    for (const {story, entry, leaf, uncertainLeaf} of tickets.values()) {
      const node: Vertex = {row: story, edges: [], problems: []};
      graph.set(story.storyId, node);
      const indexed = resolve({path: story.ticket.index, value: entry}, true);
      const pulled = leaf && resolve(leaf, true);
      function merge(kind: 'direct' | 'gates') {
        const a = indexed[kind],
          b = pulled?.[kind],
          c = inherited[kind];
        budget.charge('graph', 1 + c.ids.size + c.problems.length + c.missing.size);
        const start = node.problems.length;
        const ids = new Set<string>();
        // Keep only corroborated targets when both entry and leaf exist.
        if (uncertainLeaf) node.problems.push(uncertainty(uncertainLeaf));
        else {
          node.problems.push(...a.problems, ...(b?.problems ?? []));
          for (const id of a.ids) if (!b || b.ids.has(id)) ids.add(id);
          for (const id of a.missing)
            if (!b || b.missing.has(id))
              node.problems.push({
                path: story.ticket.index,
                code: 'DEPENDENCY_STORY_MISSING',
                chain: [story.storyId, id],
              });
          if (
            b &&
            (ids.size !== a.ids.size ||
              ids.size !== b.ids.size ||
              a.missing.size !== b.missing.size ||
              [...a.missing].some((id) => !b.missing.has(id)))
          )
            node.problems.push(uncertainty(leaf!));
        }
        for (const id of c.ids) ids.add(id);
        node.problems.push(...c.problems);
        for (const id of c.missing)
          node.problems.push({path: metadata!.path, code: 'DEPENDENCY_STORY_MISSING', chain: [story.storyId, id]});
        node.edges.push(...ids);
        return node.problems.length === start ? [...ids] : null;
      }
      story.dependsOn = merge('direct');
      story.epicGates = merge('gates');
    }
  }
  return graph;
}
