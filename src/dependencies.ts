import {snapshotReader} from './snapshot.ts';
import {ticketSnapshot} from './bmad7-snapshot.ts';
import {checkTicketLink} from './create.ts';
import path from 'node:path';
import type {DependencyCheck, DependencyExtraction, DependencyStory, Issue, Project, Registry, StatusSource, StoryLink} from './types.ts';
import {compareStoryIds, readTicketTree, ticketKind, type TicketTree} from './bmad7.ts';
import {parseRegistry, journalFile, migrationPending} from './state.ts';
import {CliError, problem} from './errors.ts';
import {unlinkedChanges, workflowIssue} from './workflow-links.ts';
import {verifyReceipt} from './close.ts';

function edgesOf(row?: DependencyStory) {
  return row?.dependsOn ? [...row.dependsOn, ...row.epicGates ?? []] : [];
}

function validateGraph(stories: DependencyStory[], tree: TicketTree) {
  const byId = new Map(stories.map(row => [row.storyId, row]));
  const edges = new Map(stories.map(row => [row.storyId, edgesOf(row)]));
  const invalidate = (id: string, code: string, message: string, details: Record<string, unknown> = {}) => {
    const row = byId.get(id)!;
    row.extractionState = 'invalid';
    const ticket = tree.stories.get(id)?.ticket;
    row.issues.push({code, message, storyId: id, path: ticket?.leaf ?? ticket?.index ?? tree.index, ...details});
  };
  for (const row of stories) {
    const seen = new Set<string>();
    for (const dependency of edges.get(row.storyId)!) {
      if (seen.has(dependency)) invalidate(row.storyId, 'DEPENDENCY_DUPLICATE', `Duplicate dependency ${dependency}`, {dependency});
      seen.add(dependency);
      if (!byId.has(dependency)) invalidate(row.storyId, 'DEPENDENCY_STORY_MISSING', `Story ${row.storyId} depends on missing story ${dependency}`, {dependency});
      if (dependency === row.storyId) invalidate(row.storyId, 'DEPENDENCY_SELF_REFERENCE', `Story ${row.storyId} depends on itself`, {chain: [row.storyId, row.storyId]});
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
    for (const memberId of component) invalidate(memberId, 'DEPENDENCY_CYCLE', `Dependency cycle: ${chain.join(' -> ')}`, {chain, members: component});
  };
  for (const row of stories) if (!indices.has(row.storyId)) visit(row.storyId);
  for (const row of stories) if (row.extractionState !== 'known') row.dependsOn = null;
}

type Reader = ReturnType<typeof snapshotReader>;

async function ticketSources(project: Project) {
  const {initiative} = project.config.bmad;
  if (!initiative) throw new CliError('INVALID_CONFIG', 'No BMAD 7 initiative specified');
  const index = path.join(initiative, 'tickets', 'tickets.toml');
  let reader: Reader = snapshotReader(project);
  const report: DependencyExtraction = {schemaVersion:1, source:{path:index, sha256:null}, stories:[], issues:[]};
  const gates: DependencyStory[] = [];
  try {
    const snapshot = await ticketSnapshot(project.root, initiative);
    reader = snapshot;
    report.source = {path:index, sha256:snapshot.hashes[index] ?? null, files:snapshot.hashes};
    const tree = await readTicketTree(project.root, initiative, snapshot, {inspectGraph: true});
    report.stories = tree.declarations.sort((a,b)=>compareStoryIds(a.storyId,b.storyId));
    report.issues.push(...tree.issues);
    for (const epic of tree.epics) {
      if (epic.status === null) continue;
      const members = tree.backlog.filter(s => s.id.startsWith(epic.id + '.')).map(s => s.id);
      gates.push({
        storyId: epic.slug, title: epic.title, fields: [],
        extractionState: epic.gateIssue ? 'invalid' : 'known',
        dependsOn: [...members, ...epic.gates], issues: epic.gateIssue ? [epic.gateIssue] : []
      });
    }
    validateGraph([...report.stories, ...gates], tree);
    for (const gate of gates) {
      if (!gate.issues.length) continue;
      for (const row of report.stories.filter(row => row.epicGates?.includes(gate.storyId))) {
        row.extractionState = 'invalid';
        row.dependsOn = null;
        row.issues.push(...gate.issues);
      }
    }
    return {reader, tree, report, gates, initiative, backlog: tree.backlog, epics: tree.epics};
  } catch (error) {
    report.issues.push(problem(error));
    return {reader, tree: undefined, report, gates, initiative, backlog: [], epics: []};
  }
}

export async function extractDependencies(project: Project): Promise<DependencyExtraction> {
  const {report, reader} = await ticketSources(project);
  report.issues.push(...await reader.verify());
  return report;
}

function dependencyPaths(storyId: string, byId: Map<string, DependencyStory>) {
  const paths = new Map<string, string[]>([[storyId, [storyId]]]);
  const queue = [storyId];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i], row = byId.get(id)!;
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
  return {paths, ordered};
}

export function emptyDependencyCheck<T extends string | null>(storyId: T): Omit<DependencyCheck, 'storyId'> & {storyId: T} {
  return {schemaVersion: 1, storyId, epicGates: [], dependencyState: 'unknown', dependsOn: null, blockedBy: [], issues: []};
}

// Share verified evidence within this command only. The final filesystem check bypasses these caches.
function completionEvidence(project: Project, registry: Registry | null, tree: TicketTree | undefined, reader: Reader) {
  const statuses = tree?.statuses;
  const archives = new Map<string, ReturnType<typeof verifyReceipt>>();
  const verifiedArchives = new Set<string>();
  const checkArchive = async (id: string, link: StoryLink) => {
    if (!archives.has(id)) archives.set(id, verifyReceipt(project, id, link, {checkMain: link.phase === 'archived'}));
    const tasks = await archives.get(id)!;
    verifiedArchives.add(id);
    return tasks;
  };
  const inspectCompletion = async (id: string) => {
    let status: string | null = null;
    try {
      if (!registry || !statuses) throw new CliError('DEPENDENCY_STATE_UNKNOWN', `Could not determine whether story ${id} is complete`);
      const epic = tree?.epics.find(e=>e.slug === id);
      if (epic) return {done:epic.status === 'done', status:epic.status, issues:[]};
      const record = statuses.story(id);
      status = record.status;
      const kind = ticketKind(status);
      if (kind === 'unknown') throw new CliError('DEPENDENCY_STATE_UNKNOWN', `Unknown BMAD status for story ${id}: ${status}`);
      const link = registry.stories[id];
      if (!link) return {done: kind === 'done', status, issues: []};
      if (record.key !== link.statusKey || link.source !== tree?.stories.get(id)?.ticket?.index) throw new CliError('CHANGE_CONFLICT', `Source or status key changed for story ${id}`);
      if (link.phase !== 'closed') return {done: false, status, issues: []};
      if (link.storyFile) await reader.read(link.storyFile);
      await checkArchive(id, link);
      const conflict = workflowIssue(link, status);
      if (conflict) throw new CliError(conflict.code, conflict.message);
      return {done: true, status, issues: []};
    } catch (caught) {return {done: false, status, issues: [{code: 'DEPENDENCY_STATE_UNKNOWN', message: `Could not verify completion of story ${id}`, storyId: id, cause: problem(caught)}]};}
  };
  const completion = new Map<string, ReturnType<typeof inspectCompletion>>();
  const completed = (id: string) => {
    if (!completion.has(id)) completion.set(id, inspectCompletion(id));
    return completion.get(id)!;
  };
  return {checkArchive, completed, verifiedArchives};
}

export async function readDependencyContext(project: Project, {disconnected = false} = {}) {
  const guard = snapshotReader(project);
  const pending = await guard.read(journalFile,true);
  await guard.read('.mad-openspec/config.json',true);
  const {report: extraction, backlog, epics, initiative, reader, tree, gates} = await ticketSources(project);
  const issues: Issue[] = [];
  if (pending) issues.push(problem(migrationPending()));
  const statuses = tree?.statuses ?? null;
  let registry: Registry | null = null;
  try {
    const raw = await reader.read('.mad-openspec/registry.json', true);
    if (disconnected && raw) throw new CliError('PROJECT_NOT_INITIALIZED','Registry found without a connection');
    registry = parseRegistry(raw?.toString('utf8') ?? null);
  } catch (caught) {issues.push(problem(caught));}
  const {source} = extraction;
  const sources = {
    initiative: {path: initiative, state: source.files ? 'present' : 'invalid'},
    backlog: {path: source.path, state: tree ? 'present' : source.files && source.sha256 === null ? 'missing' : 'invalid'}
  } satisfies Record<string, StatusSource>;
  const linkIssues = new Map<string, Issue>();
  if (registry) {
    for (const id of Object.keys(project.config.migration?.links ?? {})) {
      if (!registry.stories[id]) linkIssues.set(id,{code:'CHANGE_CONFLICT',message:'Missing migrated link for '+id,storyId:id});
    }
    for (const [id, link] of Object.entries(registry.stories)) {
      try {
        if (!tree) throw new CliError('CHANGE_CONFLICT', 'Could not verify the initiative');
        await checkTicketLink(project, tree, id, link);
      } catch (error) {
        linkIssues.set(id, {...problem(error), storyId:id});
      }
    }
  }
  let unlinked: Awaited<ReturnType<typeof unlinkedChanges>> = [];
  if (registry && !disconnected) {
    try {
      unlinked = await unlinkedChanges(project, registry);
      for (const issue of unlinked) if (!linkIssues.has(issue.storyId)) linkIssues.set(issue.storyId, issue);
    } catch (error) {issues.push(problem(error));}
  }
  const byId = new Map([...extraction.stories, ...gates].map(story => [story.storyId, story]));
  const reached = new Set<string>();
  const {checkArchive, completed, verifiedArchives} = completionEvidence(project, registry, tree, reader);
  const check = async (storyId: string): Promise<DependencyCheck> => {
    const own = byId.get(storyId);
    const result: DependencyCheck = {...emptyDependencyCheck(storyId), epicGates: own?.epicGates ?? [], dependencyState: 'ready', dependsOn: own?.dependsOn ?? null, issues: [...extraction.issues, ...issues]};
    if (!own) {
      result.dependencyState = extraction.issues.length ? (extraction.issues.some(i => i.code === 'INVALID_BACKLOG') ? 'invalid' : 'unknown') : 'invalid';
      if (!extraction.issues.length) result.issues.push({code: 'DEPENDENCY_STORY_MISSING', message: `Story ${storyId} is missing from the available backlog`, storyId});
      return result;
    }
    // A pending operation prevents starting this story. For dependants it is an unfinished prerequisite.
    const selected = registry?.stories[storyId];
    if (selected && statuses && !linkIssues.has(storyId)) {
      const issue = workflowIssue(selected, statuses.story(storyId).status);
      if (issue) result.issues.push({...issue, storyId});
      if (selected.phase === 'closed' && !issue) result.issues.push(...(await completed(storyId)).issues);
    }
    if (result.issues.length) result.dependencyState = 'unknown';
    const {paths, ordered} = dependencyPaths(storyId, byId);
    for (const id of paths.keys()) {
      const row = byId.get(id)!;
      const conflict = linkIssues.get(id);
      if (!conflict) reached.add(id);
      if (conflict) {
        result.issues.push({...conflict, chain:paths.get(id)});
        if (result.dependencyState !== 'invalid') result.dependencyState = 'unknown';
      }
      result.issues.push(...row.issues.map(issue => ({...issue, chain: issue.chain ?? paths.get(id)})));
      if (row.extractionState === 'invalid') result.dependencyState = 'invalid';
      else if (row.extractionState === 'unknown' && result.dependencyState !== 'invalid') result.dependencyState = 'unknown';
    }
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
  const verifyUnchanged = async (selected?: string) => {
    if (selected) reached.add(selected);
    const changed: Issue[] = [];
    if (registry && !disconnected) {
      try {
        for (const issue of await unlinkedChanges(project, registry)) {
          if (reached.has(issue.storyId)) changed.push({...issue, code: 'SOURCE_CHANGED'});
        }
      } catch (error) {changed.push(problem(error));}
    }
    if (tree && registry) for (const id of reached) {
      const link = registry.stories[id];
      try {
        if (!link) continue;
        if (verifiedArchives.has(id)) await verifyReceipt(project, id, link, {checkMain: link.phase === 'archived'});
        else await checkTicketLink(project, tree, id, link);
      } catch (error) {
        changed.push({code: 'SOURCE_CHANGED', message: 'Link or archive changed for story ' + id, storyId: id, cause: problem(error)});
      }
    }
    return [...changed, ...await reader.verify(), ...await guard.verify()];
  };
  return {extraction, backlog, epics, registry, statuses, issues, sources, linkIssues, unlinked, check, checkArchive, verifyUnchanged};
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
  const lines = report.stories.map(row => `${row.storyId} ${row.title ?? ''} | ${row.extractionState} | dependencies: ${row.dependsOn === null ? '?' : edgesOf(row).join(', ') || 'none'}`);
  for (const row of report.stories) for (const issue of row.issues) lines.push(`  ${row.storyId} ${issue.code}: ${issue.message} (${issue.path ?? report.source.path}${issue.line ? ':'+issue.line : ''})`);
  for (const issue of report.issues) lines.push(`${issue.code}: ${issue.message}`);
  return `${lines.join('\n')}\n`;
}

export function formatDependencyCheck(report: DependencyCheck) {
  const lines = [`Story ${report.storyId}: dependencies ${report.dependencyState}`];
  for (const blocker of report.blockedBy) {
    const kind = blocker.type === 'epic' ? 'epic' : 'story';
    lines.push(`${report.dependencyState === 'blocked' ? `Story ${report.storyId} is blocked. First complete ${kind} ${blocker.storyId}` : `Unfinished prerequisite: ${kind} ${blocker.storyId}`} — «${blocker.title ?? 'unknown title'}» (BMAD: ${blocker.bmadStatus ?? '?'}, phase: ${blocker.phase ?? '—'}; ${blocker.chain.join(' -> ')})`);
  }
  for (const issue of report.issues) lines.push(`${issue.code}: ${issue.message}${issue.path ? ` (${issue.path}:${issue.line ?? '?'})` : ''}${issue.chain ? ` (${(issue.chain as string[]).join(' -> ')})` : ''}`);
  return `${lines.join('\n')}\n`;
}
