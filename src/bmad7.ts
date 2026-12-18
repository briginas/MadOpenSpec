import path from 'node:path';
import {parse as parseToml} from 'smol-toml';
import {parse as parseYaml} from 'yaml';
import {installation, queryTickets, object, version7} from './bmad7-install.ts';
import type {TicketSnapshot} from './bmad7-snapshot.ts';
import {CliError, problem} from './errors.ts';
import type {BmadStatuses, BmadBacklog, BmadReader} from './bmad-adapter.ts';
import type {DependencyStory, Epic, Issue, Story, TicketEvidence} from './types.ts';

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

function frontmatter(snapshot: TicketSnapshot, file: string) {
  const match = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/m.exec(snapshot.files.get(file)?.toString() ?? '');
  if (!match || match.index !== 0) invalid(file, 'Нет frontmatter');
  const data = parseYaml(match[1]);
  if (!object(data)) invalid(file, 'Неверный frontmatter');
  return data;
}

type Row = Record<string, unknown>;
type Container = Epic & {slug: string; status: string | null; gates: string[]};
const idPattern = /^[1-9]\d*$/;
function refs(value: unknown, epicId: string, file: string): string[] {
  if (!Array.isArray(value)) invalid(file, 'Нет списка after');
  return value.map(v => {
    if (typeof v === 'number' && Number.isSafeInteger(v) && v > 0) return epicId + '.' + v;
    if (typeof v === 'string' && /^(?:[1-9]\d*\.[1-9]\d*|epic-[^/]+)$/.test(v)) return v;
    invalid(file, `Неверная ссылка after: ${v}`);
  });
}

async function evidence(root: string, initiative: string, snapshot: TicketSnapshot, epic: Container, row: Row, id: string): Promise<{ticket: TicketEvidence; candidate: string}> {
  const home = path.join(initiative, 'tickets', epic.slug);
  const dir = path.join(home, 'tickets');
  const index = path.join(dir, 'tickets.toml');
  const found = await queryTickets(root, initiative, id);
  for (const key of ['epic', 'id', 'type', 'title', 'file', 'status', 'state', 'after', 'gated_by']) {
    if (JSON.stringify(found[key]) !== JSON.stringify(row[key])) invalid(index, `Расхождение status и find для ${id}: ${key}`);
  }
  if (found.folder !== epic.slug || found.epic_file !== path.resolve(root, home, epic.slug + '.md') || !snapshot.files.has(path.join(home, epic.slug + '.md')))
    invalid(index, 'Неверный источник эпика ' + id);
  if (!snapshot.files.has(index)) invalid(index, 'Отсутствует индекс тикета');
  const leaf = typeof row.file === 'string' ? path.join(dir, row.file) : null;
  if (found.story_file !== (leaf && path.resolve(root, leaf)) || (leaf && (path.dirname(leaf) !== dir || String(frontmatter(snapshot, leaf).id) !== String(row.id))))
    invalid(index, 'Файл истории не соответствует ' + id);
  if (typeof found.plan !== 'string' || path.dirname(found.plan) !== path.resolve(root, dir) || !found.plan.endsWith('.md'))
    invalid(index, 'Неверный путь плана ' + id);
  const candidate = path.relative(root, found.plan);
  const plan = snapshot.files.has(candidate) ? candidate : null;
  if (plan) {
    const data = frontmatter(snapshot, plan);
    if (String(data.ticket) !== String(row.id) || !board.has(String(row.status)) || data.status !== row.status || board.get(String(row.status)) !== row.state)
      invalid(plan, 'План не соответствует тикету ' + id);
  } else if (row.status !== '' || row.state !== (leaf ? 'backlog' : 'planned')) invalid(candidate, 'Не подтверждён статус ' + id);
  return {candidate, ticket: {initiative, epicSlug: epic.slug, entryId: String(row.id), index, leaf, plan, planStatus: plan ? String(row.status) : null}};
}

export async function readTicketTree(root: string, initiative: string, snapshot: TicketSnapshot) {
  await installation(root);
  const index = path.join(initiative, 'tickets', 'tickets.toml');
  const bytes = snapshot.files.get(index);
  if (!bytes) invalid(index, 'Не найден индекс инициативы');
  const containerFile = path.join(initiative, path.basename(initiative) + '.md');
  if (frontmatter(snapshot, containerFile).type !== 'initiative') invalid(containerFile, 'Неверный тип инициативы');
  const declared = parseToml(bytes.toString().replace(/^\uFEFF/, '')).epic;
  if (!Array.isArray(declared)) invalid(index, 'Нет списка эпиков');
  const data = await queryTickets(root, initiative);
  if (data.container_type !== 'initiative' || !Array.isArray(data.epics) || !Array.isArray(data.tickets)) invalid(index, 'Некорректная инициатива');
  const containers = new Map<string, Container>();
  for (const item of data.epics) {
    if (!object(item) || !idPattern.test(String(item.id)) || typeof item.slug !== 'string' || !/^epic-[^/]+$/.test(item.slug) || containers.has(item.slug))
      invalid(index, 'Некорректный или неоднозначный эпик');
    const id = String(item.id);
    const entry = declared.find(e => object(e) && String(e.id) === id);
    if (!object(entry) || entry.slug !== item.slug || [...containers.values()].some(e => e.id === id)) invalid(index, 'Не удалось подтвердить эпик ' + id);
    if (item.folder !== null && (item.folder !== item.slug || typeof item.status !== 'string')) invalid(index, 'Нет данных эпика ' + id);
    const status = item.folder === null ? null : String(item.status || 'in-progress');
    if (status) {
      const file = path.join(initiative, 'tickets', item.slug, item.slug + '.md');
      const metadata = frontmatter(snapshot, file);
      if (metadata.type !== 'epic' || (metadata.status || 'in-progress') !== status) invalid(file, 'Не подтверждён статус эпика ' + id);
    }
    if (status && !['in-progress','done','dropped'].includes(status)) invalid(index, 'Неизвестный статус эпика ' + id);
    containers.set(item.slug, {id, slug: item.slug, title: String(entry.title ?? item.slug), status, gates: status ? refs(item.gated_by, id, index) : []});
  }
  if (declared.length !== containers.size) invalid(index, 'Неполный список эпиков');
  const epics = [...containers.values()];
  const entries = new Map<string, string>();
  const legacyKeys = new Map<string,string>();
  const legacyStoryIds = new Set<string>();
  for (const epic of epics) {
    const file = path.join(initiative, 'tickets', epic.slug, 'tickets', 'tickets.toml');
    const bytes = snapshot.files.get(file);
    if (!bytes) continue;
    const items = parseToml(bytes.toString().replace(/^\uFEFF/, '')).entry ?? [];
    if (!Array.isArray(items)) invalid(file, 'Неверный индекс тикетов');
    for (const entry of items) {
      if (!object(entry) || !idPattern.test(String(entry.id))) invalid(file, 'Неверный ID тикета');
      const id = epic.id + '.' + entry.id;
      if (entries.has(id)) invalid(file, 'Повторный ID ' + id);
      entries.set(id, file);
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
    if (!Array.isArray(values) || !values.every(w => object(w) && typeof w.epic === 'string' && containers.has(w.epic))) invalid(index, 'Нет достоверных данных ' + flag);
    for (const warning of values) warnings.push({...warning, flag});
  }
  if (data.problems !== undefined && !Array.isArray(data.problems)) invalid(index, 'Неверный формат problems');
  // A diagnostic tied to a single plan only affects that ticket and its dependants.
  const problems = (data.problems ?? []).map(String);
  for (const row of data.tickets) {
    if (!object(row)) invalid(index, 'Неверный формат тикета');
    const epic = containers.get(String(row.epic));
    const id = String(row.ref);
    if (!entries.has(id) || !epic || !idPattern.test(String(row.id)) || id !== epic.id + '.' + row.id || stories.has(id)) invalid(index, 'Неоднозначный ID ' + id);
    const story: Story = {id, title: typeof row.title === 'string' ? row.title : null};
    stories.set(id, story);
    const declaration: DependencyStory = {storyId: id, title: story.title, fields: [], extractionState: 'known', dependsOn: [], issues: []};
    declarations.push(declaration);
    try {
      if (!story.title?.trim() || !epic.status || !['story', 'spike', 'bug'].includes(String(row.type))) invalid(index, 'Неполный тикет ' + id);
      const resolved = await evidence(root, initiative, snapshot, epic, row, id);
      story.ticket = resolved.ticket;
      planTargets.set(id, resolved.candidate);
      records.set(id, {key: initiative + '#' + id, status: String(row.status || row.state)});
      const source = story.ticket.leaf ?? story.ticket.index;
      const warning = warnings.find(w => w.epic === epic.slug && (!w.ref || w.ref === id));
      if (warning || (object(row.drift) && row.drift.after)) invalid(source, `Конфликт зависимостей ${id}: ${JSON.stringify(warning ?? row.drift)}`);
      const inherited = refs(row.gated_by ?? [], epic.id, source);
      if (JSON.stringify(inherited) !== JSON.stringify(epic.gates)) invalid(source, 'Несогласованные зависимости эпика ' + id);
      const direct = refs(row.after, epic.id, source);
      for (const gate of inherited) if (!direct.includes(gate)) direct.push(gate);
      declaration.dependsOn = direct.filter(ref => !ref.startsWith('epic-'));
      declaration.epicGates = direct.filter(ref => ref.startsWith('epic-'));
    } catch (error) {
      declaration.extractionState = 'unknown';
      declaration.dependsOn = null;
      declaration.issues.push({...problem(error), storyId: id});
    }
  }
  for (const [id, file] of entries) if (!stories.has(id)) invalid(file, 'В ответе нет тикета ' + id);
  for (const message of problems) {
    const owner = declarations.find(d => d.issues.some(issue =>
      typeof issue.path === 'string' && message.includes(path.relative(initiative, issue.path).split(path.sep).join('/'))));
    const issue = {code:'TICKET_PROBLEM', path:index, message};
    if (owner) owner.issues.push(issue);
    else issues.push(issue);
  }
  const statuses: BmadStatuses = {
    story(id) {return records.get(id) ?? invalid(index, 'Нет достоверного статуса ' + id);},
    epic: id => epics.find(e => e.id === id)?.status ?? null
  };
  return {index, issues, statuses, stories, legacyKeys, legacyStoryIds, planTargets, backlog: [...stories.values()], epics, declarations};
}

export type TicketTree = Awaited<ReturnType<typeof readTicketTree>>;

export const bmad7 = {
  version: version7,
  statusKind: ticketKind,
  epicId: (id: string) => id.split('.')[0],
  read: readTicketTree
} satisfies BmadReader & {read(root: string, initiative: string, snapshot: TicketSnapshot): Promise<BmadBacklog>};
