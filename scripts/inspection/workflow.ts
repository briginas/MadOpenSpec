import {archiveProgress, collectArchive} from './archive.ts';
import {ownershipHash, validRegistry} from '../../src/state.ts';
import type {StoryLink} from '../../src/types.ts';
import type {Source, Sources, Table} from './evidence.ts';
import {configPath, fail, type Story} from './report.ts';
import type {Group, Ticket, Warn} from './tickets.ts';

type File = Source<Table>;
type Groups = Map<string, Group>;
export type Workflow = {registry: File; anchors: Table; changes: string};
type Evidence = {marker: File; layout?: File; checklist?: File; archive?: Awaited<ReturnType<typeof collectArchive>>};

function identities(groups: Groups, expected: number) {
  const tickets = new Map<string, Ticket>();
  const legacy = new Map<string, number>();
  let complete = groups.size === expected;
  for (const {folder, tickets: entries} of groups.values()) {
    const rows = folder.index?.value?.entry ?? [];
    if (
      folder.directory.error ||
      (folder.listing?.error && !folder.listing.plansOnly) ||
      folder.index?.error ||
      !Array.isArray(rows) ||
      entries.size !== rows.length
    )
      complete = false;
    for (const ticket of entries.values()) {
      tickets.set(ticket.story.storyId, ticket);
      const key = ticket.entry.v6_key;
      if (typeof key === 'string') legacy.set(key, (legacy.get(key) ?? 0) + 1);
    }
  }
  return {tickets, legacy, complete};
}

function namePattern(archived: boolean) {
  return archived ? /^\d{4}-\d\d-\d\d-story-(\d+)-(\d+)$/ : /^story-(\d+)-(\d+)$/;
}

function locations(active: Source<string[]>, archive: Source<string[]>) {
  const paths = new Map<string, string[]>();
  for (const listing of [active, archive]) {
    const pattern = namePattern(listing === archive);
    for (const name of listing.value ?? []) {
      const match = pattern.exec(name);
      if (!match) continue;
      const id = match[1] + '.' + match[2];
      const list = paths.get(id) ?? [];
      list.push(listing.path + '/' + name);
      paths.set(id, list);
    }
  }
  return paths;
}

function matches(ticket: Ticket, link: StoryLink, anchor: unknown, ids: ReturnType<typeof identities>) {
  const {story, entry} = ticket;
  if (
    ticket.uncertainLeaf ||
    link.source !== story.ticket.index ||
    link.storyFile !== story.ticket.leaf ||
    link.statusKey !== story.ticket.initiative + '#' + story.storyId
  )
    return false;
  if (!link.original && !anchor) return true;
  return (
    !!link.original &&
    ids.complete &&
    entry.type === 'story' &&
    entry.v6_key === link.original.statusKey &&
    ids.legacy.get(link.original.statusKey) === 1 &&
    anchor === ownershipHash(link)
  );
}

function markerMatches(id: string, link: StoryLink, marker?: Table) {
  return (
    marker?.schemaVersion === 1 &&
    marker.storyId === id &&
    marker.changeId === link.changeId &&
    marker.inputHash === link.inputHash &&
    marker.source === (link.original?.source ?? link.source)
  );
}

// Keep the status policy local to the isolated package. Importing ordinary
// status would pull in project tooling. Compare with it on trusted fixtures.
function rawState({bmadStatus}: Story): Story['workflowState'] {
  switch (bmadStatus) {
    case 'done':
      return 'done';
    case 'dropped':
      return 'attention';
    case 'planned':
    case 'backlog':
    case 'draft':
    case 'ready-for-dev':
      return 'not-started';
    case 'in-progress':
    case 'in-review':
    case 'built':
    case 'blocked':
      return 'in-progress';
    default:
      return 'unknown';
  }
}

function progress(story: Story, evidence: Evidence, warn: Warn) {
  const {layout, checklist, marker} = evidence;
  if (story.phase === 'creating') {
    story.workflowState = 'attention';
    warn(marker.path, 'CREATE_INCOMPLETE', story);
  }
  if (story.phase === 'archiving' || story.phase === 'recovery-required') {
    story.workflowState = 'attention';
    warn(marker.path, 'RECOVERY_REQUIRED', story);
  }
  if (story.phase !== 'active' || !layout) return;
  if (layout.error || !checklist) warn(layout.path, layout.error ?? 'UNSUPPORTED_SCHEMA', story);
  else if (!checklist.value) warn(checklist.path, checklist.error ?? 'SOURCE_UNREADABLE', story);
  else {
    const {total, completed, remaining} = checklist.value;
    if (typeof total !== 'number' || typeof completed !== 'number' || typeof remaining !== 'number')
      fail('READER_UNAVAILABLE');
    story.tasks = {total, completed, remaining};
    if (!total) warn(checklist.path, 'EMPTY_TASKS', story);
  }
  const state = rawState(story);
  if (state === 'unknown') return;
  if (state === 'done' || state === 'attention') {
    story.workflowState = 'attention';
    if (state === 'done') warn(marker.path, 'INCONSISTENT_COMPLETION', story);
    return;
  }
  story.closure = 'open';
  if (!story.tasks?.total) return;
  story.workflowState = !story.tasks.remaining
    ? 'tasks-complete'
    : story.tasks.completed || state === 'in-progress'
      ? 'in-progress'
      : 'prepared';
}

export async function collectChanges(
  {registry, anchors, changes}: Workflow,
  read: Sources,
  initial: Groups,
  expected: number,
) {
  let links: Record<string, StoryLink> = {};
  if (registry.value) {
    if (validRegistry(registry.value)) links = registry.value.stories;
    else registry.error = 'INVALID_REGISTRY';
  }
  const active = await read.list(changes);
  const archive = await read.list(changes + '/archive');
  const observed = new Map<string, Evidence>();
  const paths = locations(active, archive);

  // Only names from confined listings may become read targets. A path in the
  // registry is a claim to compare, never a request to the native reader.
  function resolve(groups: Groups, warn: Warn) {
    const ids = identities(groups, expected);
    const candidates = new Map<Story, {link: StoryLink; dir: string}>();
    // A stable directory identity lets us narrow membership drift to the
    // names that changed. Losing the directory invalidates the entire list.
    const changed = new Set<string>();
    for (const listing of [active, archive]) {
      if (!listing.changedNames) continue;
      const pattern = namePattern(listing === archive);
      warn(listing.path, 'SOURCE_CHANGED');
      for (const name of listing.changedNames) {
        const match = pattern.exec(name);
        if (!match) continue;
        const id = match[1] + '.' + match[2];
        changed.add(id);
        warn(listing.path, 'SOURCE_CHANGED', ids.tickets.get(id)?.story, id);
      }
    }
    const failures = [registry, active, archive].filter((source) => source.error && !source.changedNames);
    if (failures.length) {
      for (const source of failures) {
        if (!ids.tickets.size) fail(source.error!);
        for (const {story} of ids.tickets.values()) warn(source.path, source.error, story);
      }
      return candidates;
    }
    const claims = new Set([...Object.keys(links), ...Object.keys(anchors), ...paths.keys()]);
    for (const id of claims) {
      if (!changed.has(id) && !ids.tickets.has(id))
        warn(
          links[id] ? registry.path : (paths.get(id)?.[0] ?? configPath),
          links[id] ? 'CHANGE_CONFLICT' : 'UNLINKED_CHANGE',
          undefined,
          id,
        );
    }
    for (const [id, ticket] of ids.tickets) {
      if (changed.has(id)) continue;
      const {story} = ticket;
      const link = links[id];
      const dirs = paths.get(id) ?? [];
      if (!link) {
        if (dirs.length || anchors[id]) warn(dirs[0] ?? configPath, 'UNLINKED_CHANGE', story);
        else {
          story.linkState = 'unlinked';
          story.workflowState = rawState(story);
          if (story.bmadStatus !== null) story.closure = story.bmadStatus === 'done' ? 'closed' : 'open';
        }
        continue;
      }
      const dir = dirs[0];
      const archived = link.phase === 'archived' || link.phase === 'closed';
      const location = archived
        ? dir?.startsWith(archive.path + '/') && link.archivePath === dir
        : dir === changes + '/' + link.changeId && link.archivePath === null;
      if (!matches(ticket, link, anchors[id], ids) || dirs.length !== 1 || !location) {
        warn(registry.path, 'CHANGE_CONFLICT', story);
        continue;
      }
      candidates.set(story, {link, dir});
    }
    return candidates;
  }

  for (const [story, {dir, link}] of resolve(initial, () => {})) {
    const marker = await read.file(dir + '/.mad-openspec-link.json', 'CHANGE_CONFLICT');
    const evidence: Evidence = {marker};
    observed.set(story.storyId, evidence);
    if (!markerMatches(story.storyId, link, marker.value)) continue;
    if (link.phase === 'closed' || link.phase === 'archived')
      evidence.archive = await collectArchive(read, changes.slice(0, -'changes'.length), dir, link, marker);
    if (link.phase !== 'active') continue;
    const layout = await read.file(dir + '/.openspec.yaml', 'UNSUPPORTED_SCHEMA');
    evidence.layout = layout;
    if (!layout.error && (!layout.value || layout.value.schema === 'spec-driven'))
      evidence.checklist = await read.file(dir + '/tasks.md', 'SOURCE_UNREADABLE');
  }

  return (groups: Groups, warn: Warn) => {
    for (const [story, {link}] of resolve(groups, warn)) {
      const evidence = observed.get(story.storyId);
      const marker = evidence?.marker;
      // Replacing an archive directory can also invalidate its marker.
      // Report both observations even when ownership can no longer be proved.
      for (const source of evidence?.archive?.observations ?? [])
        if (source.error) warn(source.path, source.error, story);
      if (!evidence || !markerMatches(story.storyId, link, marker?.value)) {
        warn(marker?.path ?? registry.path, marker?.error ?? 'CHANGE_CONFLICT', story);
        continue;
      }
      story.linkState = 'linked';
      story.changeId = link.changeId;
      story.phase = link.phase;
      story.archivePath = link.archivePath;
      if (evidence.archive) archiveProgress(story, evidence.archive, link, warn);
      else progress(story, evidence, warn);
    }
  };
}
