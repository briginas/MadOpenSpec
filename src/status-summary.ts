import type {Epic, Issue, StatusReport, StatusRow, WorkflowCounts, WorkflowState} from './types.ts';
import {bmad, compareStoryIds, type BmadReader, type BmadStatuses} from './bmad-adapter.ts';

const missingDependenciesCode = 'DEPENDENCIES_FIELD_MISSING';
export const requiresAttention = (issue: Issue) => issue.code !== missingDependenciesCode;

export function workflowState(row: StatusRow, reliable = true, statusKind: BmadReader['statusKind'] = bmad.statusKind): WorkflowState {
  if (row.phase && !['active', 'closed'].includes(row.phase)) return 'attention';
  if (row.issues.some(i => i.code === 'INCONSISTENT_COMPLETION')) return 'attention';
  if (!reliable || row.issues.length || row.bmadStatus === null) return 'unknown';
  const kind = statusKind(row.bmadStatus);
  if (kind === 'attention') return kind;
  if (row.phase === 'closed') return kind === 'done' ? 'done' : 'attention';
  if (row.phase === 'active') {
    if (kind === 'done') return 'attention';
    if (!row.tasks || row.tasks.total < 1) return 'unknown';
    if (row.tasks.remaining === 0) return 'tasks-complete';
    if (row.tasks.completed > 0 || kind === 'in-progress') return 'in-progress';
    return 'prepared';
  }
  return kind;
}

export function countStories(rows: StatusRow[]): WorkflowCounts {
  const counts: WorkflowCounts = {total: rows.length, 'not-started': 0, prepared: 0, 'in-progress': 0, 'tasks-complete': 0, done: 0, attention: 0, unknown: 0};
  for (const row of rows) counts[row.workflowState]++;
  return counts;
}

export function emptyStatus(): StatusReport {
  return {
    schemaVersion: 1, stories: [], issues: [], epics: [],
    inputs: {connection: {state: 'unknown', path: '.mad-openspec/config.json'}, backlog: {state: 'unknown', path: null}, sprintStatus: {state: 'unknown', path: null}},
    summary: {stage: 'unknown', counts: countStories([]), activeStoryIds: [], nextSteps: []}
  };
}

export function summarizeStatus(report: StatusReport, epics: Epic[], statuses: BmadStatuses | null) {
  report.stories.sort((a, b) => compareStoryIds(a.storyId, b.storyId));
  const byId = new Map(epics.map(e => [e.id, e]));
  // Preserve orphaned registry stories without inventing a known epic title.
  for (const row of report.stories) if (!byId.has(row.epicId)) byId.set(row.epicId, {id: row.epicId, title: null});
  report.epics = [...byId.values()].sort((a, b) => compareStoryIds(a.id, b.id)).map(epic => {
    const rows = report.stories.filter(s => s.epicId === epic.id);
    return {epicId: epic.id, title: epic.title, bmadStatus: statuses?.epic(epic.id) ?? null, storyIds: rows.map(s => s.storyId), counts: countStories(rows)};
  });
  const counts = countStories(report.stories);
  const activeStoryIds = report.stories.filter(s => s.phase !== null && s.phase !== 'closed' || ['in-progress', 'tasks-complete'].includes(s.workflowState)).map(s => s.storyId);
  const {connection, backlog, sprintStatus} = report.inputs;
  let stage: StatusReport['summary']['stage'];
  const nextSteps: string[] = [];
  if (report.issues.some(requiresAttention) || report.stories.some(s => s.issues.some(requiresAttention))) {
    stage = 'attention';
    nextSteps.push('Устраните указанную диагностику и повторите status.');
  } else if (report.inputs.initiative) {
    if (connection.state !== 'present') {
      stage = 'not-connected';
      nextSteps.push('Подключите инициативу: mad-openspec connect.');
    } else if (!counts.total) {
      stage = 'planning';
      nextSteps.push('Подготовьте истории в инициативе BMAD 7.');
    } else if (counts.done === counts.total && !report.epics.some(e => !e.storyIds.length)) {
      stage = 'complete';
    } else {
      stage = activeStoryIds.length ? 'implementation' : 'ready';
      nextSteps.push('Проверьте зависимости: mad-openspec change check --story N.M --json.');
    }
  } else if (backlog.state === 'unknown') {
    stage = 'unknown';
    nextSteps.push('Настройте BMAD (mad-openspec setup) или подключите готовые документы через connect с явными путями.');
  } else if (backlog.state !== 'present' || !counts.total || sprintStatus.state !== 'present') {
    stage = 'planning';
    if (backlog.state !== 'present' || !counts.total) nextSteps.push('Подготовьте epics и stories: $bmad-create-epics-and-stories.');
    if (sprintStatus.state !== 'present') nextSteps.push('Подготовьте sprint status: $bmad-sprint-planning.');
  } else if (connection.state !== 'present') {
    stage = 'not-connected';
    nextSteps.push('Подключите backlog: mad-openspec connect.');
  } else if (activeStoryIds.length) {
    stage = 'implementation';
    if (counts['tasks-complete']) nextSteps.push('Для stories с выполненными tasks завершите проверки кода, затем выполните mad-openspec change close <change-id>.');
    if (counts.prepared || counts['in-progress']) nextSteps.push('Продолжите выбранную story через $mad-openspec-apply; перед реализацией требуется успешный change check.');
  } else if (counts.done === counts.total) {
    stage = report.epics.some(e => e.storyIds.length === 0) ? 'planning' : 'complete';
    if (stage === 'planning') nextSteps.push('Подготовьте stories для пустых epics: $bmad-create-epics-and-stories.');
  } else {
    stage = 'ready';
    nextSteps.push('Выберите следующую story и подготовьте change через $mad-openspec-prepare.');
  }
  report.summary = {stage, counts, activeStoryIds, nextSteps};
  return report;
}
