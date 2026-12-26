import {readiness} from './readiness.ts';
import {diagnostics, fail, type Budget, type Code, type Epic, type Report, type Story} from './report.ts';
import type {Source, Sources, Table} from './evidence.ts';
import {collectChanges, type Workflow} from './workflow.ts';
import {resolveDeclarations} from './declarations.ts';

type File = Source<Table>;
type Folder = {
  epic: Epic;
  directory: Source<string[]>;
  metadata?: File;
  index?: File;
  listing?: Source<string[]>;
  documents: File[];
};
export type Ticket = {story: Story; entry: Table; leaf?: File; uncertainLeaf?: Source<unknown>};
export type Group = {folder: Folder; tickets: Map<string, Ticket>};
export type Warn = (path: string, code?: Code, story?: Story, orphanId?: string) => void;

function table(value: unknown): value is Table {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function id(value: unknown) {
  return (typeof value === 'string' || typeof value === 'number') &&
    /^[1-9]\d*$/.test(String(value)) &&
    Number.isSafeInteger(Number(value))
    ? String(value)
    : undefined;
}
function title(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null;
}
function unique(rows: unknown[], key: 'id' | 'slug') {
  const values = new Map<string, Table | null>();
  for (const row of rows) {
    if (!table(row)) continue;
    const value = key === 'id' ? id(row.id) : typeof row.slug === 'string' ? row.slug : undefined;
    if (value) values.set(value, values.has(value) ? null : row);
  }
  return values;
}

async function collect(epic: Epic, root: string, read: Sources) {
  const dir = root + '/tickets/' + epic.epicSlug;
  const directory = await read.list(dir);
  const folder: Folder = {epic, directory, documents: []};
  if (!directory.value) return folder;
  folder.metadata = await read.file(dir + '/' + epic.epicSlug + '.md');
  folder.listing = await read.list(dir + '/tickets');
  if (folder.listing.value) {
    folder.index = await read.file(dir + '/tickets/tickets.toml');
    for (const name of folder.listing.value) {
      if (name.length > 3 && name.endsWith('.md')) folder.documents.push(await read.file(dir + '/tickets/' + name));
    }
  }
  return folder;
}

function indexed(folder: Folder, initiative: string, warn: Warn) {
  const {epic, directory, metadata, index, listing} = folder;
  const tickets = new Map<string, Ticket>();
  if (directory.error) warn(directory.path, directory.error);
  if (!metadata) return tickets;
  const meta = metadata.value;
  const status = meta?.status ?? 'in-progress';
  if (
    meta?.type === 'epic' &&
    (meta.parent === undefined || meta.parent === initiative.split('/').at(-1)) &&
    typeof status === 'string' &&
    ['in-progress', 'done', 'dropped'].includes(status)
  ) {
    epic.bmadStatus = status;
  } else warn(metadata.path, metadata.error);
  if (listing?.error) warn(listing.path, listing.error);
  if (!index) return tickets;
  if (!index.value) {
    if (index.error || folder.documents.length || listing?.value?.includes('tickets.toml'))
      warn(index.path, index.error);
    return tickets;
  }
  const rows = index.value.entry ?? [];
  if (!Array.isArray(rows) || Object.keys(index.value).some((k) => !['entry', 'next_id'].includes(k))) {
    warn(index.path);
    return tickets;
  }
  const entries = unique(rows, 'id');
  if (entries.size !== rows.length) warn(index.path);
  for (const [entryId, entry] of [...entries].sort(([a], [b]) => Number(a) - Number(b))) {
    if (!entry || !isKind(entry.type)) {
      warn(index.path);
      continue;
    }
    const storyId = epic.epicId + '.' + entryId;
    const story: Story = {
      storyId,
      epicId: epic.epicId,
      title: title(entry.title),
      bmadStatus: null,
      ticket: {
        initiative,
        epicSlug: epic.epicSlug,
        entryId,
        index: index.path,
        leaf: null,
        plan: null,
        planStatus: null,
      },
      linkState: 'unknown',
      changeId: null,
      phase: null,
      archivePath: null,
      tasks: null,
      closure: 'unknown',
      workflowState: 'unknown',
      dependencyState: 'unknown',
      dependsOn: null,
      epicGates: null,
      blockedBy: [],
      issues: [],
    };
    epic.storyIds.push(storyId);
    tickets.set(entryId, {story, entry});
  }
  return tickets;
}

function isKind(value: unknown) {
  return value === 'story' || value === 'spike' || value === 'bug';
}

const states = new Set(['draft', 'ready-for-dev', 'in-progress', 'in-review', 'built', 'done', 'blocked', 'dropped']);

function match({folder, tickets}: Group, warn: Warn) {
  const {documents, listing, epic} = folder;
  const leaves = new Map<string, File[]>();
  const plans = new Map<string, File[]>();
  const stems = new Map<string, string>();
  let uncertainPlan: Source<unknown> | undefined;
  let uncertainLeaf: Source<unknown> | undefined;
  if (listing?.error) {
    uncertainPlan = listing;
    if (!listing.plansOnly) uncertainLeaf = listing;
  }
  for (const file of documents) {
    const name = file.path.split('/').at(-1)!;
    const data = file.value;
    if (!data) {
      // An unreadable plan may name any entry in this epic.
      uncertainPlan = file;
      if (!name.endsWith('-plan.md')) uncertainLeaf = file;
      warn(file.path, file.error);
      continue;
    }
    if (isKind(data.type)) {
      const key = id(data.id);
      if (!key || !tickets.has(key)) {
        warn(file.path);
        continue;
      }
      const group = leaves.get(key) ?? [];
      group.push(file);
      leaves.set(key, group);
      stems.set(name.slice(0, -3), key);
    } else if (!('ticket' in data)) {
      if (name.endsWith('-plan.md')) uncertainPlan = file;
      else if (/^(story|bug|spike)-/.test(name) || 'id' in data) uncertainLeaf = file;
      else continue;
      warn(file.path);
    }
  }
  for (const file of documents) {
    const data = file.value;
    if (!data || !('ticket' in data) || isKind(data.type)) continue;
    const key = id(data.ticket) ?? (typeof data.ticket === 'string' ? stems.get(data.ticket) : undefined);
    if (!key || !tickets.has(key)) {
      warn(file.path);
      continue;
    }
    const group = plans.get(key) ?? [];
    group.push(file);
    plans.set(key, group);
  }
  for (const [key, ticket] of tickets) {
    const {story, entry} = ticket;
    const matches = leaves.get(key) ?? [];
    const leaf = matches[0];
    const meta = leaf?.value;
    if (
      uncertainLeaf ||
      matches.length > 1 ||
      (meta && (meta.type !== entry.type || (meta.parent !== undefined && meta.parent !== epic.epicSlug)))
    ) {
      ticket.uncertainLeaf = uncertainLeaf ?? leaf;
      warn(ticket.uncertainLeaf.path, ticket.uncertainLeaf.error, story);
    } else if (leaf) {
      ticket.leaf = leaf;
      story.ticket.leaf = leaf.path;
      story.title = title(meta?.title) ?? story.title;
    }
    if (folder.directory.error) warn(folder.directory.path, folder.directory.error, story);
    if (!story.title) warn(story.ticket.index, undefined, story);
    const candidates = plans.get(key) ?? [];
    const plan = candidates[0];
    if (uncertainPlan || candidates.length > 1) {
      const source = uncertainPlan ?? plan;
      warn(source.path, source.error, story);
    } else if (plan) {
      const status = plan.value?.status;
      if (typeof plan.value?.ticket === 'string' && !id(plan.value.ticket) && !ticket.leaf) {
        warn(plan.path, undefined, story);
        continue;
      }
      story.ticket.plan = plan.path;
      if (typeof status === 'string' && states.has(status)) story.bmadStatus = story.ticket.planStatus = status;
      else warn(plan.path, undefined, story);
    } else if (!ticket.uncertainLeaf) story.bmadStatus = leaf ? 'backlog' : 'planned';
  }
}

export async function backlog(result: Report, rows: unknown[], read: Sources, budget: Budget, workflow: Workflow) {
  const initiative = result.inputs.initiative.path!;
  const index = result.inputs.backlog.path!;
  const seen = new Set<string>();
  const warn: Warn = (path, code = 'INVALID_TICKET_SOURCE', story, orphanId) => {
    const storyId = story?.storyId ?? orphanId;
    const key = JSON.stringify([path, code, storyId]);
    if (seen.has(key)) return;
    seen.add(key);
    const issue = {code, message: diagnostics[code], path, ...(storyId && {storyId})};
    result.issues.push(issue);
    story?.issues.push(issue);
  };
  const ids = unique(rows, 'id');
  const slugs = unique(rows, 'slug');
  if (ids.size !== rows.length) warn(index, 'INVALID_BACKLOG');
  const folders: Folder[] = [];
  for (const [epicId, row] of [...ids].sort(([a], [b]) => Number(a) - Number(b))) {
    const slug = row?.slug;
    if (!row || typeof slug !== 'string' || !/^epic-[a-zA-Z0-9._-]+$/.test(slug) || slugs.get(slug) !== row) {
      warn(index, 'INVALID_BACKLOG');
      continue;
    }
    const epic: Epic = {epicId, epicSlug: slug, title: title(row.title), bmadStatus: null, storyIds: []};
    folders.push(await collect(epic, initiative, read));
  }
  if (rows.length && !folders.length) fail('INVALID_BACKLOG');

  // Use provisional identities only to choose bounded reader requests.
  // Rebuild from rechecked sources before exposing any of those results.
  function project(notify: Warn) {
    const groups = new Map<string, Group>();
    for (const source of folders) {
      const folder = {...source, epic: {...source.epic, storyIds: []}};
      const group = {folder, tickets: indexed(folder, initiative, notify)};
      groups.set(folder.epic.epicId, group);
      match(group, notify);
    }
    return groups;
  }
  const changes = await collectChanges(
    workflow,
    read,
    project(() => {}),
    rows.length,
  );
  await read.verify();
  const groups = project(warn);
  result.epics = [...groups.values()].map((g) => g.folder.epic);
  for (const group of groups.values()) for (const {story} of group.tickets.values()) result.stories.push(story);
  changes(groups, warn);
  const graph = resolveDeclarations(groups, budget, {
    path: index,
    error: groups.size === rows.length ? undefined : 'INVALID_BACKLOG',
  });
  readiness(graph, result, budget);
  if (result.issues.length) {
    result.availability = result.stories.length ? 'partial' : 'unavailable';
    if (!result.stories.length) result.epics = [];
  }
}
