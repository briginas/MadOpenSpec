import {compareStoryIds, type BmadAdapter, type BmadStatuses} from './bmad-adapter.ts';
import {configFiles, findBmadDocument, resolveBmadConfig} from './bmad6-discovery.ts';
import type {Scalar} from 'yaml';
import type {DependencyField, DependencyStory, Epic, Story, StoryLink} from './types.ts';
import {readFile} from 'node:fs/promises';
import {parseDocument, isMap, isScalar} from 'yaml';
import {CliError} from './errors.ts';
import {assertWritablePath} from './paths.ts';
import {atomicWrite} from './state.ts';
import {withoutFences} from './markdown.ts';

export async function readBacklog(file: string) {
  const raw = await readFile(file, 'utf8');
  return parseBacklog(raw, file);
}

export function parseBacklog(raw: string, file = '') {
  const {stories} = parseBacklogDocument(raw, file);
  if (!stories.length) throw new CliError('INVALID_BACKLOG', 'Не найдены заголовки Epic N / Story N.M', {path: file});
  return stories;
}

export function parseBacklogDocument(raw: string, file = '') {
  const lines = raw.split(/\r?\n/);
  const visible = withoutFences(raw).split('\n');
  if (visible[0]?.trim() === '---') {
    let end = 1;
    while (end < visible.length && !/^(?:---|\.\.\.)\s*$/.test(visible[end])) end++;
    visible.fill('', 0, end + 1);
  }
  const stories: (Story & {title: string; text: string})[] = [];
  const epics: Epic[] = [];
  let epic: string | null = null;
  for (let i = 0; i < visible.length; i++) {
    const header = /^## Epic ([1-9]\d*):\s*(.+)$/.exec(visible[i]);
    if (header) {
      epic = header[1];
      if (epics.some(e => e.id === epic)) throw new CliError('INVALID_BACKLOG', `Повторный epic ${epic}`, {path: file});
      epics.push({id: epic, title: header[2].trim()});
    } else if (/^#{1,2} /.test(visible[i])) epic = null;
    const match = /^### Story ([1-9]\d*\.[1-9]\d*):\s*(.+)$/.exec(visible[i]);
    if (!match) continue;
    if (match[1].split('.')[0] !== epic || stories.some(s => s.id === match[1])) throw new CliError('INVALID_BACKLOG', `Неоднозначная story ${match[1]}`, {path: file});
    let end = i + 1;
    while (end < visible.length && !/^#{1,3} /.test(visible[end])) end++;
    stories.push({id: match[1], title: match[2].trim(), text: lines.slice(i, end).join('\n'), line: i + 1});
  }
  if (!epics.length) throw new CliError('INVALID_BACKLOG', 'Не найдены заголовки Epic N', {path: file});
  return {epics, stories};
}

export function parseDependencyField(story: Story, source: string): DependencyStory {
  const lines = withoutFences(story.text ?? '').split(/\r?\n/);
  const fields: DependencyField[] = [];
  const label = /^ {0,3}\*\*(Зависимости|Dependencies)(?::\*\*|\*\*:)[ \t]*(.*)$/iu;
  const boundary = /^(?: {0,3}\*\*[^*]+(?::\*\*|\*\*:)| {0,3}#{1,6}\s)/u;
  for (let i = 0; i < lines.length; i++) {
    const match = label.exec(lines[i]);
    if (!match) continue;
    const value = [match[2]];
    let end = i + 1;
    while (end < lines.length && lines[end].trim() && !boundary.test(lines[end])) value.push(lines[end++]);
    fields.push({label: match[1], line: (story.line ?? 1) + i, value: value.join('\n')});
  }
  const row: DependencyStory = {storyId: story.id, title: story.title, extractionState: 'unknown', dependsOn: null, fields, issues: []};
  const fail = (code: string, message: string) => {
    row.issues.push({code, message, storyId: story.id, path: source, line: fields[0]?.line ?? story.line ?? 1, fields});
    return row;
  };
  if (!fields.length) return fail('DEPENDENCIES_FIELD_MISSING', 'Поле Зависимости / Dependencies отсутствует; уточните его поддерживаемой формой');
  if (fields.length !== 1) return fail('DEPENDENCIES_FIELD_AMBIGUOUS', 'Повторное поле зависимостей; оставьте одно однозначное поле');
  const value = fields[0].value.trim().replace(/\s+/gu, ' ');
  const id = '[1-9]\\d*\\.[1-9]\\d*';
  let ids: string[] | null = null;
  if (/^(?:нет|отсутствуют|none|нет зависимостей между stories)\.?$/u.test(value) ||
    new RegExp(`^только существующий движок и интерфейс; Story ${id} для завершения этой story не требуется\\.$`, 'u').test(value)) ids = [];
  else if (new RegExp(`^Story ${id}(?:, Story ${id})*(?:\\.|; будущих stories нет\\.)?$`, 'u').test(value)) {
    ids = [...value.matchAll(/Story ([1-9]\d*\.[1-9]\d*)/g)].map(match => match[1]);
  }
  if (ids === null) return fail('DEPENDENCIES_FIELD_UNSUPPORTED', 'Значение поля не распознано целиком; уточните его поддерживаемой формой');
  row.extractionState = 'known';
  row.dependsOn = ids.sort(compareStoryIds);
  return row;
}

export async function readSprint(file: string) {
  const raw = await readFile(file, 'utf8');
  return parseSprint(raw, file);
}

export function parseSprint(raw: string, file = '') {
  const doc = parseDocument(raw);
  if (doc.errors.length || !isMap(doc.contents) || !isMap(doc.get('development_status', true))) throw new CliError('INVALID_SPRINT_STATUS', `Неверный sprint-status: ${doc.errors.map(e => e.message).join('; ')}`, {path: file});
  const map = doc.get('development_status', true);
  if (!isMap(map)) throw new CliError('INVALID_SPRINT_STATUS', 'Ожидается development_status map');
  if (map.items.some(pair => !isScalar(pair.key) || typeof pair.key.value !== 'string' || !isScalar(pair.value) || typeof pair.value.value !== 'string')) throw new CliError('INVALID_SPRINT_STATUS', 'Ожидаются строковые ключи и статусы', {path: file});
  return {raw, doc, statuses: Object.fromEntries(map.items.map(pair => [(pair.key as Scalar<string>).value, (pair.value as Scalar<string>).value]))};
}

export function findStatusKey(statuses: Record<string, string>, storyId: string) {
  const prefix = storyId.replace('.', '-');
  const matches = Object.keys(statuses).filter(k => k === prefix || k.startsWith(`${prefix}-`));
  if (matches.length !== 1) throw new CliError('AMBIGUOUS_STORY_STATUS', `Для story ${storyId} найдено ключей статуса: ${matches.length}`);
  return matches[0];
}

export async function resolveStatusKey(sprintPath: string, storyId: string) {
  return findStatusKey((await readSprint(sprintPath)).statuses, storyId);
}

export async function prepareStoryCompletion(project: {root: string; config: {bmad: {sprintStatus?: string}}}, link: Pick<StoryLink, 'statusKey' | 'storyFile'>, {now = new Date().toISOString().slice(0, 10)}: {now?: string} = {}) {
  if (!project.config.bmad.sprintStatus) throw new CliError('UNSUPPORTED_VERSION', 'Для записи требуется BMAD 6');
  const sprintPath = await assertWritablePath(project.root, project.config.bmad.sprintStatus);
  const {raw, doc, statuses} = await readSprint(sprintPath);
  if (typeof statuses[link.statusKey] !== 'string') throw new CliError('AMBIGUOUS_STORY_STATUS', 'Зарегистрированный ключ BMAD отсутствует');
  const writes = [];
  if (link.storyFile) {
    const file = await assertWritablePath(project.root, link.storyFile);
    const text = await readFile(file, 'utf8');
    const lines = [...text.matchAll(/^Status:[ \t]*([^\r\n]*)(\r?)$/gm)];
    if (lines.length !== 1) throw new CliError('INVALID_STORY_FILE', 'Story-файл должен содержать ровно одну строку Status:', {path: file});
    if (lines[0][1].trim() !== 'done') writes.push({file, before: text, after: text.replace(/^Status:[ \t]*[^\r\n]*(\r?)$/m, 'Status: done$1')});
  }
  if (statuses[link.statusKey] !== 'done') {
    doc.setIn(['development_status', link.statusKey], 'done');
    if (doc.has('last_updated') && !isScalar(doc.get('last_updated', true))) throw new CliError('INVALID_SPRINT_STATUS', 'last_updated должен быть скалярным');
    doc.set('last_updated', String(now));
    writes.unshift({file: sprintPath, before: raw, after: doc.toString()});
  }
  return writes;
}

export async function completeStory(project: {root: string; config: {bmad: {sprintStatus?: string}}}, link: Pick<StoryLink, 'statusKey' | 'storyFile'>, options?: {now?: string}) {
  const writes = await prepareStoryCompletion(project, link, options);
  for (const {file, before, after} of writes) {
    if (await readFile(file, 'utf8') !== before) throw new CliError('SOURCE_CHANGED', 'BMAD-документ изменён другим процессом', {path: file});
    await atomicWrite(project.root, file, after);
  }
}

function statusLookup(statuses: Record<string, string>): BmadStatuses {
  return {
    story(id) {
      const key = findStatusKey(statuses, id);
      return {key, status: statuses[key]};
    },
    epic: id => statuses[`epic-${id}`] ?? null
  };
}

export const bmad6: BmadAdapter = {
  version: '6.12.4',
  configFiles,
  validateManifest(text) {
    const doc = parseDocument(text);
    if (doc.errors.length) throw new CliError('INVALID_BMAD_MANIFEST', 'Неверный YAML manifest BMAD');
    if (doc.getIn(['installation', 'version']) !== bmad6.version) throw new CliError('UNSUPPORTED_VERSION', `Требуется BMAD v${bmad6.version}`);
  },
  resolveConfig: resolveBmadConfig,
  findDocument: findBmadDocument,
  sources({config: {bmad}}) {
    if (!bmad.epics) throw new CliError('UNSUPPORTED_VERSION', 'Требуется подключение BMAD 6');
    return {backlog: bmad.epics, status: bmad.sprintStatus, manifest: bmad.manifest};
  },
  readBacklog,
  parseBacklog(raw, source, allowEmpty) {
    const {stories: backlog, epics} = parseBacklogDocument(raw, source);
    if (!allowEmpty && !backlog.length) throw new CliError('INVALID_BACKLOG', 'Не найдены заголовки Epic N / Story N.M', {path: source});
    return {backlog, epics, declarations: backlog.map(story => parseDependencyField(story, source))};
  },
  epicId: id => id.split('.')[0],
  async readStatuses(file) {
    return statusLookup((await readSprint(file)).statuses);
  },
  parseStatuses: (raw, file) => statusLookup(parseSprint(raw, file).statuses),
  statusKind(status) {
    if (status === 'done') return 'done';
    if (status === 'in-progress' || status === 'review') return 'in-progress';
    if (status === 'backlog' || status === 'ready-for-dev') return 'not-started';
    return 'unknown';
  },
  async completionPending(project, target) {
    return (await prepareStoryCompletion(project, target)).length > 0;
  },
  completeStory
};
