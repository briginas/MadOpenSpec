import {snapshotReader} from './snapshot.ts';
export {snapshotReader} from './snapshot.ts';
import {ticketSnapshot} from './bmad7-snapshot.ts';
import {checkTicketLink} from './create.ts';
import path from 'node:path';
import {createHash} from 'node:crypto';
import type {DependencyCheck, DependencyExtraction, DependencyStory, Epic, Issue, Project, Registry, StatusSource, Story} from './types.ts';
import {bmad, bmad7, readerFor, compareStoryIds, type BmadStatuses} from './bmad-adapter.ts';
export {parseDependencyField} from './bmad.ts';
import {parseRegistry, journalFile, migrationPending} from './state.ts';
import {CliError, asError, problem} from './errors.ts';
import {verifyReceipt} from './close.ts';

const hash = (raw: Uint8Array) => createHash('sha256').update(raw).digest('hex');

export function extractDependencyGraph(raw: string, source: string, {allowEmpty = false} = {}): {report: DependencyExtraction; backlog: Story[]; epics: Epic[]} {
  const {backlog, epics, declarations} = bmad.parseBacklog(raw, source, allowEmpty);
  const stories = declarations.sort((a, b) => compareStoryIds(a.storyId, b.storyId));
  validateGraph(stories, source);
  return {backlog, epics, report: {schemaVersion: 1, source: {path: source, sha256: hash(Buffer.from(raw))}, stories, issues: []}};
}

function edgesOf(row?: DependencyStory) {
  return row?.dependsOn ? [...row.dependsOn, ...row.epicGates ?? []] : [];
}

function validateGraph(stories: DependencyStory[], source: string) {
  const byId = new Map(stories.map(row => [row.storyId, row]));
  const edges = new Map(stories.map(row => [row.storyId, edgesOf(row)]));
  const invalidate = (id: string, code: string, message: string, details: Record<string, unknown> = {}) => {
    const row = byId.get(id)!;
    row.extractionState = 'invalid';
    row.issues.push({code, message, storyId: id, path: source, line: row.fields[0]?.line, fields: row.fields, ...details});
  };
  for (const row of stories) {
    const seen = new Set<string>();
    for (const dependency of edges.get(row.storyId)!) {
      if (seen.has(dependency)) invalidate(row.storyId, 'DEPENDENCY_DUPLICATE', `Повторная зависимость ${dependency}`, {dependency});
      seen.add(dependency);
      if (!byId.has(dependency)) invalidate(row.storyId, 'DEPENDENCY_STORY_MISSING', `Story ${row.storyId} зависит от отсутствующей story ${dependency}`, {dependency});
      if (dependency === row.storyId) invalidate(row.storyId, 'DEPENDENCY_SELF_REFERENCE', `Story ${row.storyId} зависит от себя`, {chain: [row.storyId, row.storyId]});
    }
  }
  // Strongly connected components identify every story participating in a cycle.
  let index = 0;
  const indices = new Map<string, number>(), low = new Map<string, number>();
  const stack: string[] = [], onStack = new Set<string>();
  const visit = (id: string) => {
    indices.set(id, index); low.set(id, index++); stack.push(id); onStack.add(id);
    for (const dependency of edges.get(id)!) {
      if (!byId.has(dependency)) continue;
      if (!indices.has(dependency)) {visit(dependency); low.set(id, Math.min(low.get(id)!, low.get(dependency)!));}
      else if (onStack.has(dependency)) low.set(id, Math.min(low.get(id)!, indices.get(dependency)!));
    }
    if (low.get(id) !== indices.get(id)) return;
    const component: string[] = [];
    let member: string;
    do {member = stack.pop()!; onStack.delete(member); component.push(member);} while (member !== id);
    if (component.length < 2) return;
    component.sort(compareStoryIds);
    const members = new Set(component), start = component[0];
    const cycle = (current: string, path: string[]): string[] | null => {
      for (const dependency of edges.get(current)!) {
        if (dependency === start) return [...path, start];
        if (members.has(dependency) && !path.includes(dependency)) {
          const found = cycle(dependency, [...path, dependency]);
          if (found) return found;
        }
      }
      return null;
    };
    const chain = cycle(start, [start])!;
    for (const memberId of component) invalidate(memberId, 'DEPENDENCY_CYCLE', `Цикл зависимостей: ${chain.join(' -> ')}`, {chain, members: component});
  };
  for (const row of stories) if (!indices.has(row.storyId)) visit(row.storyId);
  for (const row of stories) if (row.extractionState === 'invalid') row.dependsOn = null;

}

async function readExtraction(project: Project, reader: ReturnType<typeof snapshotReader>, allowEmpty = false) {
  const source = bmad.sources(project).backlog;
  let raw: Buffer | null = null;
  try {
    raw = await reader.read(source);
    const extracted = extractDependencyGraph(raw!.toString('utf8'), source, {allowEmpty});
    extracted.report.source.sha256 = hash(raw!);
    return {...extracted, sourceState: {state: 'present', path: source} satisfies StatusSource};
  } catch (caught) {
    return {backlog: [] as Story[], epics: [] as Epic[], sourceState: {state: asError(caught).code === 'ENOENT' ? 'missing' : 'invalid', path: source} satisfies StatusSource, report: {schemaVersion: 1, source: {path: source, sha256: raw ? hash(raw) : null}, stories: [], issues: [problem(caught)]} satisfies DependencyExtraction};
  }
}

type Reader = ReturnType<typeof snapshotReader>;

async function ticketSources(project: Project, initiative: string) {
  const index = path.join(initiative, 'tickets', 'tickets.toml');
  let reader: Reader = snapshotReader(project);
  const report: DependencyExtraction = {schemaVersion:1, source:{path:index, sha256:null}, stories:[], issues:[]};
  const gates: DependencyStory[] = [];
  try {
    const snapshot = await ticketSnapshot(project.root, initiative);
    reader = snapshot;
    report.source = {path:index, sha256:snapshot.hashes[index] ?? null, files:snapshot.hashes};
    const tree = await bmad7.read(project.root, initiative, snapshot);
    report.stories = tree.declarations.sort((a,b)=>compareStoryIds(a.storyId,b.storyId));
    report.issues.push(...tree.issues);
    for (const epic of tree.epics) {
      if (epic.status === null) continue;
      const members = tree.backlog.filter(s => s.id.startsWith(epic.id + '.')).map(s => s.id);
      gates.push({storyId:epic.slug, title:epic.title, extractionState:'known', dependsOn:[...new Set([...members,...epic.gates])], fields:[], issues:[]});
    }
    validateGraph([...report.stories, ...gates], index);
    for (const gate of gates) {
      if (!gate.issues.length) continue;
      for (const row of report.stories.filter(row => row.epicGates?.includes(gate.storyId))) {
        row.extractionState = 'invalid';
        row.dependsOn = null;
        row.issues.push(...gate.issues);
      }
    }
    return {reader, tree, report, gates, backlog:tree.backlog, epics:tree.epics, sourceState:{state:'present',path:index} satisfies StatusSource};
  } catch (error) {
    report.issues.push(problem(error));
    return {reader, tree:undefined, report, gates, backlog:[], epics:[], sourceState:{state:'invalid',path:index} satisfies StatusSource};
  }
}

async function sourcesFor(project: Project, allowEmpty = false) {
  if (project.config.bmad.initiative) return ticketSources(project, project.config.bmad.initiative);
  const reader = snapshotReader(project);
  return {...await readExtraction(project, reader, allowEmpty), reader, tree:undefined, gates:[]};
}

export async function extractDependencies(project: Project): Promise<DependencyExtraction> {
  const {report, reader} = await sourcesFor(project);
  report.issues.push(...await reader.verify());
  return report;
}

export async function readDependencyContext(project: Project, {allowEmptyBacklog = false, disconnected = false, migrationRegistry}: {allowEmptyBacklog?:boolean; disconnected?:boolean; migrationRegistry?:Registry} = {}) {
  const guard = snapshotReader(project);
  const pending = !migrationRegistry && await guard.read(journalFile,true);
  await guard.read('.mad-openspec/config.json',true);
  const {report: extraction, backlog, epics, sourceState, reader, tree, gates} = await sourcesFor(project, allowEmptyBacklog);
  const issues: Issue[] = [];
  if (pending) issues.push(problem(migrationPending()));
  let registry: Registry | null = null, statuses: BmadStatuses | null = tree?.statuses ?? null;
  try {
    const raw = await reader.read('.mad-openspec/registry.json', true);
    if (disconnected && raw) throw new CliError('PROJECT_NOT_INITIALIZED','Реестр без подключения');
    registry = migrationRegistry ?? parseRegistry(raw?.toString('utf8') ?? null);
  } catch (caught) {issues.push(problem(caught));}
  const initiative = project.config.bmad.initiative;
  const sprintSource: StatusSource = {state:'unknown', path:null};
  const sources = {backlog:sourceState, sprintStatus:sprintSource, ...(initiative ? {initiative:{state:sourceState.state, path:initiative}} : {})};
  const linkIssues = new Map<string, Issue>();
  if (!initiative) {
    const file = bmad.sources(project).status;
    sprintSource.path = file;
    try {
      const raw = await reader.read(file);
      statuses = bmad.parseStatuses(raw!.toString('utf8'), file);
      sprintSource.state = 'present';
    } catch (caught) {
      issues.push(problem(caught));
      sprintSource.state = asError(caught).code === 'ENOENT' ? 'missing' : 'invalid';
    }
  } else if (registry) {
    for (const id of Object.keys(project.config.migration?.links ?? {})) {
      if (!registry.stories[id]) linkIssues.set(id,{code:'CHANGE_CONFLICT',message:'Отсутствует перенесённая связь '+id,storyId:id});
    }
    for (const [id, link] of Object.entries(registry.stories)) {
      try {
        if (!tree) throw new CliError('CHANGE_CONFLICT', 'Не подтверждена инициатива');
        await checkTicketLink(project, tree, id, link);
      } catch (error) {
        linkIssues.set(id, {...problem(error), storyId:id});
      }
    }
  }
  const byId = new Map([...extraction.stories, ...gates].map(story => [story.storyId, story]));
  const {statusKind, epicId} = readerFor(project);
  const completion = new Map<string, Promise<{done: boolean; status: string | null; issues: Issue[]}>>();
  const completed = (id: string) => {
    if (!completion.has(id)) completion.set(id, (async () => {
      let status: string | null = null;
      try {
        if (!registry || !statuses) throw new CliError('DEPENDENCY_STATE_UNKNOWN', `Не удалось установить завершение story ${id}`);
        const epic = tree?.epics.find(e=>e.slug === id);
        if (epic) return {done:epic.status === 'done', status:epic.status, issues:[]};
        const record = statuses.story(id);
        status = record.status;
        const kind = statusKind(status);
        if (kind === 'unknown') throw new CliError('DEPENDENCY_STATE_UNKNOWN', `Неизвестный BMAD-статус story ${id}: ${status}`);
        const link = registry.stories[id];
        if (!link) return {done: kind === 'done', status, issues: []};
        if (record.key !== link.statusKey || link.source !== (tree?.stories.get(id)?.ticket?.index ?? sourceState.path)) throw new CliError('CHANGE_CONFLICT', `Источник или ключ статуса story ${id} изменён`);
        if (link.phase !== 'closed') return {done: false, status, issues: []};
        if (link.storyFile) await reader.read(link.storyFile);
        await verifyReceipt(project, id, link, {checkMain: false});
        const tasks = link.receipt?.tasks;
        if (!tasks || ![tasks.total, tasks.completed, tasks.remaining].every(n => Number.isInteger(n) && n >= 0) || tasks.total < 1 || tasks.completed !== tasks.total || tasks.remaining !== 0) throw new CliError('INVALID_TASK_RECEIPT', 'Нет подтверждённых счётчиков задач в receipt');
        if (initiative ? kind !== 'done' : await bmad.completionPending(project, link)) throw new CliError('INCONSISTENT_COMPLETION', `Закрытая story ${id} не согласована с BMAD`);
        return {done: true, status, issues: []};
      } catch (caught) {return {done: false, status, issues: [{code: 'DEPENDENCY_STATE_UNKNOWN', message: `Не подтверждено завершение story ${id}`, storyId: id, cause: problem(caught)}]};}
    })());
    return completion.get(id)!;
  };
  const check = async (storyId: string): Promise<DependencyCheck> => {
    const own = byId.get(storyId);
    const result: DependencyCheck = {schemaVersion: 1, storyId, dependencyState: 'ready', dependsOn: own?.dependsOn ?? null, blockedBy: [], issues: [...extraction.issues, ...issues]};
    if (own?.epicGates) result.epicGates = own.epicGates;
    if (!own) {
      result.dependencyState = extraction.issues.length ? (extraction.issues.some(i => i.code === 'INVALID_BACKLOG') ? 'invalid' : 'unknown') : 'invalid';
      if (!initiative || !extraction.issues.length) result.issues.push({code: 'DEPENDENCY_STORY_MISSING', message: `Story ${storyId} отсутствует в доступном backlog`, storyId});
      return result;
    }
    if (result.issues.length) result.dependencyState = 'unknown';
    const paths = new Map<string, string[]>([[storyId, [storyId]]]);
    const queue = [storyId];
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i], row = byId.get(id)!;
      const conflict = linkIssues.get(id);
      if (conflict) {
        result.issues.push({...conflict, chain:paths.get(id)});
        if (result.dependencyState !== 'invalid') result.dependencyState = 'unknown';
      }
      result.issues.push(...row.issues.map(issue => ({...issue, chain: issue.chain ?? paths.get(id)})));
      if (row.extractionState === 'invalid') result.dependencyState = 'invalid';
      else if (row.extractionState === 'unknown' && result.dependencyState !== 'invalid') result.dependencyState = 'unknown';
      for (const dependency of edgesOf(row)) if (!paths.has(dependency)) {
        paths.set(dependency, [...paths.get(id)!, dependency]); queue.push(dependency);
      }
    }
    // Postorder puts prerequisites before their dependants; BFS above fixes shortest chains.
    const ordered: string[] = [], visited = new Set<string>();
    const order = (id: string) => {
      if (visited.has(id)) return;
      visited.add(id);
      for (const dependency of edgesOf(byId.get(id))) order(dependency);
      if (id !== storyId) ordered.push(id);
    };
    order(storyId);
    for (const id of ordered) {
      if (linkIssues.has(id)) continue;
      const state = await completed(id);
      result.issues.push(...state.issues.map(issue => ({...issue, chain: paths.get(id)})));
      if (state.issues.length && result.dependencyState !== 'invalid') result.dependencyState = 'unknown';
      if (!state.done) result.blockedBy.push({...(id.startsWith('epic-') ? {type:'epic' as const} : {}), storyId: id, title: byId.get(id)?.title ?? null, bmadStatus: state.status, phase: registry?.stories[id]?.phase ?? null, chain: paths.get(id)!});
    }
    if (result.dependencyState === 'ready' && result.blockedBy.length) result.dependencyState = 'blocked';
    if (disconnected && result.dependencyState !== 'invalid') result.dependencyState = 'unknown';
    return result;
  };
  return {extraction, backlog, epics, registry, statuses, issues, sources, linkIssues, statusKind, epicId, check, verifyUnchanged: async () => [...await reader.verify(),...await guard.verify()]};
}

export function invalidateChangedCheck(result: DependencyCheck, issues: Issue[]) {
  if (!issues.length) return;
  if (result.dependencyState !== 'invalid') result.dependencyState = 'unknown';
  result.issues.push(...issues);
}

export async function checkDependencies(project: Project, storyId: string): Promise<DependencyCheck> {
  const context = await readDependencyContext(project);
  const result = await context.check(storyId);
  invalidateChangedCheck(result, await context.verifyUnchanged());
  return result;
}

export function formatExtraction(report: DependencyExtraction) {
  const lines = report.stories.map(row => `${row.storyId} ${row.title ?? ''} | ${row.extractionState} | зависимости: ${row.dependsOn === null ? '?' : edgesOf(row).join(', ') || 'нет'}`);
  for (const row of report.stories) for (const issue of row.issues) lines.push(`  ${row.storyId} ${issue.code}: ${issue.message} (${issue.path ?? report.source.path}${issue.line ? ':'+issue.line : ''})${row.fields.length ? `\n    ${row.fields.map(field => field.value).join('\n    ')}` : ''}`);
  for (const issue of report.issues) lines.push(`${issue.code}: ${issue.message}`);
  return `${lines.join('\n')}\n`;
}

export function formatDependencyCheck(report: DependencyCheck) {
  const lines = [`Story ${report.storyId}: зависимости ${report.dependencyState}`];
  for (const blocker of report.blockedBy) {
    const kind = blocker.type === 'epic' ? 'эпик' : 'story';
    lines.push(`${report.dependencyState === 'blocked' ? `Story ${report.storyId} заблокирована: сначала выполните ${kind} ${blocker.storyId}` : `Незавершённая prerequisite ${kind} ${blocker.storyId}`} — «${blocker.title ?? 'название неизвестно'}» (BMAD: ${blocker.bmadStatus ?? '?'}, фаза: ${blocker.phase ?? '—'}; ${blocker.chain.join(' -> ')})`);
  }
  for (const issue of report.issues) lines.push(`${issue.code}: ${issue.message}${issue.path ? ` (${issue.path}:${issue.line ?? '?'})` : ''}${issue.chain ? ` (${(issue.chain as string[]).join(' -> ')})` : ''}${issue.fields ? `\n  ${JSON.stringify(issue.fields)}` : ''}`);
  return `${lines.join('\n')}\n`;
}
