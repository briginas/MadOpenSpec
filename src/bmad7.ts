import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execute} from './process.ts';
import {parse as parseToml} from 'smol-toml';
import {parse as parseYaml} from 'yaml';
import {installation, queryTickets, object} from './bmad7-install.ts';
import type {TicketSnapshot} from './bmad7-snapshot.ts';
import {asError, CliError, problem} from './errors.ts';
import type {DependencyStory, Epic, Issue, Story, TicketEvidence} from './types.ts';

export interface TicketStatuses {
  story(id: string): {key: string; status: string};
  epic(id: string): string | null;
}

export function compareStoryIds(a: string, b: string) {
  return a.localeCompare(b, 'en', {numeric: true});
}

const board = new Map(Object.entries({
  draft: 'backlog', 'ready-for-dev': 'backlog', 'in-progress': 'in-progress', blocked: 'in-progress',
  'in-review': 'review', built: 'review', done: 'done', dropped: 'dropped'
}));

export function ticketKind(status: string) {
  switch (board.get(status) ?? status) {
    case 'done': return 'done';
    case 'backlog': case 'planned': return 'not-started';
    case 'review': case 'in-progress': return 'in-progress';
    case 'dropped': return 'attention';
    default: return 'unknown';
  }
}

function invalid(file: string, reason: string): never {
  throw new CliError('INVALID_TICKET_SOURCE', reason + ' (' + file + ')', {path: file});
}

function ticketIndex(bytes: Buffer, file: string) {
  try {return parseToml(bytes.toString().replace(/^\uFEFF/, ''));}
  catch (error) {invalid(file, asError(error).message);}
}

function frontmatter(snapshot: TicketSnapshot, file: string) {
  const match = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(snapshot.files.get(file)?.toString() ?? '');
  if (!match || match.index !== 0) invalid(file, 'Missing frontmatter');
  let data;
  try {data = parseYaml(match[1]);}
  catch (error) {invalid(file, asError(error).message);}
  if (!object(data)) invalid(file, 'Invalid frontmatter');
  return data;
}

type Row = Record<string, unknown>;
type Container = Epic & {slug: string; status: string | null; gates: string[]; gateIssue?: Issue};
const idPattern = /^[1-9]\d*$/;
function refs(value: unknown, epicId: string, file: string, slugs: Map<string, string>): string[] {
  if (!Array.isArray(value)) invalid(file, 'Missing after list');
  return value.map(v => {
    if (typeof v === 'number' && Number.isSafeInteger(v) && v > 0) return epicId + '.' + v;
    if (typeof v === 'string' && /^(?:[1-9]\d*\.[1-9]\d*|epic-[^/]+)$/.test(v)) return v;
    // Method returns inherited ticket gates as internal slug/id keys.
    const key = typeof v === 'string' && /^(epic-[^/]+)\/([1-9]\d*)$/.exec(v);
    if (key && slugs.has(key[1])) return slugs.get(key[1]) + '.' + key[2];
    invalid(file, `Invalid after reference: ${v}`);
  });
}

async function evidence(root: string, initiative: string, snapshot: TicketSnapshot, epic: Container, row: Row, id: string, lookups?: Row): Promise<{ticket: TicketEvidence; candidate: string}> {
  const home = path.join(initiative, 'tickets', epic.slug);
  const dir = path.join(home, 'tickets');
  const index = path.join(dir, 'tickets.toml');
  const found = lookups ? lookups[id] : await queryTickets(root, initiative, id);
  if (!object(found) || found.ref !== id) invalid(index, 'Could not verify ticket ' + id);
  for (const key of ['epic', 'id', 'type', 'title', 'file', 'status', 'state', 'after', 'gated_by']) {
    if (JSON.stringify(found[key]) !== JSON.stringify(row[key])) invalid(index, `status and find disagree for ${id}: ${key}`);
  }
  if (found.folder !== epic.slug || found.epic_file !== path.resolve(root, home, epic.slug + '.md') || !snapshot.files.has(path.join(home, epic.slug + '.md')))
    invalid(index, 'Invalid source for epic ' + id);
  if (!snapshot.files.has(index)) invalid(index, 'Missing ticket index');
  const leaf = typeof row.file === 'string' ? path.join(dir, row.file) : null;
  if (found.story_file !== (leaf && path.resolve(root, leaf)) || (leaf && (path.dirname(leaf) !== dir || String(frontmatter(snapshot, leaf).id) !== String(row.id))))
    invalid(index, 'Story file does not match ' + id);
  if (typeof found.plan !== 'string' || path.dirname(found.plan) !== path.resolve(root, dir) || !found.plan.endsWith('.md'))
    invalid(index, 'Invalid plan path for ' + id);
  const candidate = path.relative(root, found.plan);
  const plan = snapshot.files.has(candidate) ? candidate : null;
  if (plan) {
    const data = frontmatter(snapshot, plan);
    if (String(data.ticket) !== String(row.id) || !board.has(String(row.status)) || data.status !== row.status || board.get(String(row.status)) !== row.state)
      invalid(plan, 'Plan does not match ticket ' + id);
  } else if (row.status !== '' || row.state !== (leaf ? 'backlog' : 'planned')) invalid(candidate, 'Could not verify status for ' + id);
  return {candidate, ticket: {initiative, epicSlug: epic.slug, entryId: String(row.id), index, leaf, plan, planStatus: plan ? String(row.status) : null}};
}

async function inspectTickets(root: string, initiative: string, inspectGraph: boolean, batch: boolean) {
  const script = fileURLToPath(new URL('../assets/bmad7-graph.py', import.meta.url));
  const inspect = (...args: string[]) => execute('python3',
    ['-I', '-B', script, root, path.resolve(root, initiative), ...args], {cwd: root, timeout: 30000});

  let data: Row;
  try {
    data = await queryTickets(root, initiative);
  } catch (error) {
    if (!inspectGraph || asError(error).code !== 'INVALID_BACKLOG' || !/cycle through|: after /.test(asError(error).message)) throw error;
    const result = await inspect();
    if (result.code !== 0) throw error;
    const partial = JSON.parse(result.stdout);
    if (!object(partial) || partial.folder !== path.basename(initiative) || partial.store !== 'repo' || !object(partial.found)) throw error;
    return {data: partial, lookups: partial.found, partialGraph: true};
  }

  // Only use the module API if the runtime matches the shipped Method script.
  // Standalone installations retain the CLI find interface.
  let lookups: Row | undefined;
  if (batch && Array.isArray(data.tickets) && data.tickets.length > 1) {
    const result = await inspect('--find-all');
    if (result.code !== 0) throw new CliError('TICKET_READER_ERROR', result.stderr.trim() || 'Batch ticket lookup failed');
    const found = JSON.parse(result.stdout);
    if (!object(found)) invalid(initiative, 'Invalid batch ticket response');
    lookups = found;
  }
  return {data, lookups, partialGraph: false};
}

// Method deduplicates resolved keys. A shorter list reveals duplicates even
// when two different spellings name the same target.
function referenceIssue(raw: unknown, resolved: unknown, error: unknown, file: string, storyId: string): Issue | undefined {
  if (typeof error === 'string') return {code: 'DEPENDENCY_STORY_MISSING', message: `${storyId}: ${error}`, path: file, storyId};
  if (!Array.isArray(raw) || !Array.isArray(resolved) || raw.length <= resolved.length) return;
  const keys = raw.map(ref => typeof ref === 'number' ? storyId.split('.')[0] + '.' + ref : ref);
  if (new Set(keys).size === keys.length) invalid(file, 'Could not verify all dependencies for ' + storyId);
  return {code: 'DEPENDENCY_DUPLICATE', message: `Duplicate dependency for ${storyId}: ${JSON.stringify(raw)}`, path: file, storyId};
}

export async function readTicketTree(root: string, initiative: string, snapshot: TicketSnapshot, {inspectGraph = false} = {}) {
  await installation(root);
  const index = path.join(initiative, 'tickets', 'tickets.toml');
  const bytes = snapshot.files.get(index);
  if (!bytes) invalid(index, 'Initiative index not found');
  const containerFile = path.join(initiative, path.basename(initiative) + '.md');
  if (frontmatter(snapshot, containerFile).type !== 'initiative') invalid(containerFile, 'Invalid initiative type');
  const declared = ticketIndex(bytes, index).epic;
  if (!Array.isArray(declared)) invalid(index, 'Missing epic list');
  const {data, lookups, partialGraph} = await inspectTickets(root, initiative, inspectGraph, snapshot.hasModuleScript);
  if (data.container_type !== 'initiative' || !Array.isArray(data.epics) || !Array.isArray(data.tickets)) invalid(index, 'Invalid initiative');
  const slugs = new Map<string, string>();
  for (const entry of declared) if (object(entry)) slugs.set(String(entry.slug), String(entry.id));
  const containers = new Map<string, Container>();
  for (const item of data.epics) {
    if (!object(item) || !idPattern.test(String(item.id)) || typeof item.slug !== 'string' || !/^epic-[^/]+$/.test(item.slug) || containers.has(item.slug))
      invalid(index, 'Invalid or ambiguous epic');
    const id = String(item.id);
    const entry = declared.find(e => object(e) && String(e.id) === id);
    if (!object(entry) || entry.slug !== item.slug || [...containers.values()].some(e => e.id === id)) invalid(index, 'Could not verify epic ' + id);
    if (item.folder !== null && (item.folder !== item.slug || typeof item.status !== 'string')) invalid(index, 'Missing data for epic ' + id);
    const status = item.folder === null ? null : String(item.status || 'in-progress');
    let gateIssue: Issue | undefined;
    if (status) {
      const file = path.join(initiative, 'tickets', item.slug, item.slug + '.md');
      const metadata = frontmatter(snapshot, file);
      gateIssue = referenceIssue(metadata.after, item.gated_by, item.error, file, item.slug);
      if (metadata.type !== 'epic' || (metadata.status || 'in-progress') !== status) invalid(file, 'Could not verify status for epic ' + id);
    }
    if (status && !['in-progress','done','dropped'].includes(status)) invalid(index, 'Unknown status for epic ' + id);
    containers.set(item.slug, {id, slug: item.slug, title: String(entry.title ?? item.slug), status, gateIssue, gates: status ? refs(item.gated_by, id, index, slugs) : []});
  }
  if (declared.length !== containers.size) invalid(index, 'Incomplete epic list');
  const epics = [...containers.values()];
  const entries = new Map<string, Row>();
  const legacyKeys = new Map<string,string>();
  const legacyStoryIds = new Set<string>();
  for (const epic of epics) {
    const file = path.join(initiative, 'tickets', epic.slug, 'tickets', 'tickets.toml');
    const bytes = snapshot.files.get(file);
    if (!bytes) continue;
    const items = ticketIndex(bytes, file).entry ?? [];
    if (!Array.isArray(items)) invalid(file, 'Invalid ticket index');
    for (const entry of items) {
      if (!object(entry) || !idPattern.test(String(entry.id))) invalid(file, 'Invalid ticket ID');
      const id = epic.id + '.' + entry.id;
      if (entries.has(id)) throw new CliError('INVALID_BACKLOG', 'Duplicate ID ' + id, {storyId: id, path: file});
      entries.set(id, entry);
      if (typeof entry.v6_key === 'string') {
        legacyKeys.set(id,entry.v6_key);
        if (entry.type === 'story') legacyStoryIds.add(id);
      }
    }
  }
  const planTargets = new Map<string, string>();
  const stories = new Map<string, Story>();
  const records = new Map<string, {key: string; status: string}>();
  const issues: Issue[] = [];
  const declarations: DependencyStory[] = [];
  const warnings: Row[] = [];
  for (const flag of ['unpinned_after', 'undeclared_after', 'order_conflict']) {
    const values = data[flag];
    if (!Array.isArray(values) || !values.every(w => object(w) && typeof w.epic === 'string' && containers.has(w.epic))) invalid(index, 'Unreliable data for ' + flag);
    for (const warning of values) warnings.push({...warning, flag});
  }
  if (data.problems !== undefined && !Array.isArray(data.problems)) invalid(index, 'Invalid problems format');
  // A diagnostic tied to a single plan only affects that ticket and its dependants.
  const problems = (data.problems ?? []).map(String);
  for (const row of data.tickets) {
    if (!object(row)) invalid(index, 'Invalid ticket format');
    const epic = containers.get(String(row.epic));
    const id = String(row.ref);
    if (stories.has(id)) throw new CliError('INVALID_BACKLOG', 'Duplicate ID ' + id, {storyId: id, path: index});
    if (!entries.has(id) || !epic || !idPattern.test(String(row.id)) || id !== epic.id + '.' + row.id) invalid(index, 'Ambiguous ID ' + id);
    const story: Story = {id, title: typeof row.title === 'string' ? row.title : null};
    stories.set(id, story);
    const declaration: DependencyStory = {storyId: id, title: story.title, fields: [], extractionState: 'known', dependsOn: [], issues: []};
    declarations.push(declaration);
    try {
      if (!story.title?.trim() || !epic.status || !['story', 'spike', 'bug'].includes(String(row.type))) invalid(index, 'Incomplete ticket ' + id);
      const resolved = await evidence(root, initiative, snapshot, epic, row, id, lookups);
      story.ticket = resolved.ticket;
      planTargets.set(id, resolved.candidate);
      records.set(id, {key: initiative + '#' + id, status: String(row.status || row.state)});
      const source = story.ticket.leaf ?? story.ticket.index;
      if (object(row.drift) && row.drift.after) invalid(source, `Dependency conflict for ${id}: ${JSON.stringify(row.drift)}`);
      const entry = entries.get(id)!;
      const leaf = story.ticket.leaf ? frontmatter(snapshot, story.ticket.leaf) : undefined;
      const issue = epic.gateIssue ?? referenceIssue(leaf?.after, row.after, row.error, source, id)
        ?? referenceIssue(entry.after, row.after, undefined, story.ticket.index, id);
      if (issue) {
        declaration.extractionState = 'invalid';
        declaration.dependsOn = null;
        declaration.issues.push(issue);
        continue;
      }
      const inherited = refs(row.gated_by ?? [], epic.id, source, slugs);
      if (JSON.stringify(inherited) !== JSON.stringify(epic.gates)) invalid(source, 'Inconsistent dependencies for epic ' + id);
      const direct = refs(row.after, epic.id, source, slugs);
      for (const gate of inherited) if (!direct.includes(gate)) direct.push(gate);
      declaration.dependsOn = direct.filter(ref => !ref.startsWith('epic-'));
      declaration.epicGates = direct.filter(ref => ref.startsWith('epic-'));
      const warning = warnings.find(w => {
        if (w.epic !== epic.slug || (w.ref && w.ref !== id)) return false;
        // Order conflicts name an epic pair, not every ticket in the waiting epic.
        if (w.flag !== 'order_conflict' || typeof w.after !== 'string') return true;
        const target = slugs.get(w.after);
        return !target || direct.some(ref => ref === w.after || ref.startsWith(target + '.'));
      });
      if (warning) {
        const message = `Dependency conflict for ${id}: ${JSON.stringify(warning)}`;
        if (!partialGraph) invalid(source, message);
        // Keep resolved edges for cycle diagnosis before withholding uncertain lists.
        declaration.extractionState = 'unknown';
        declaration.issues.push({code: 'INVALID_TICKET_SOURCE', message, path: source, storyId: id});
      }
    } catch (error) {
      declaration.extractionState = 'unknown';
      declaration.dependsOn = null;
      declaration.issues.push({...problem(error), storyId: id});
    }
  }
  for (const id of entries.keys()) if (!stories.has(id)) invalid(index, 'Response is missing ticket ' + id);
  for (const message of problems) {
    const owner = declarations.find(d => d.issues.some(issue =>
      typeof issue.path === 'string' && message.includes(path.relative(initiative, issue.path).split(path.sep).join('/'))));
    const issue = {code:'TICKET_PROBLEM', path:index, message};
    if (owner) owner.issues.push(issue);
    else issues.push(issue);
  }
  const statuses: TicketStatuses = {
    story(id) {return records.get(id) ?? invalid(index, 'Unreliable status for ' + id);},
    epic: id => epics.find(e => e.id === id)?.status ?? null
  };
  return {index, issues, statuses, stories, legacyKeys, legacyStoryIds, planTargets, backlog: [...stories.values()], epics, declarations};
}

export type TicketTree = Awaited<ReturnType<typeof readTicketTree>>;
