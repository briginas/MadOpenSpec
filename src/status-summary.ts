import type {Epic, StatusReport, StatusRow, WorkflowCounts, WorkflowState} from './types.ts';
import {compareStoryIds, ticketKind, type TicketStatuses} from './bmad7.ts';

export function workflowState(row: StatusRow, reliable: boolean): WorkflowState {
  if (row.phase && !['active', 'closed'].includes(row.phase)) return 'attention';
  if (row.issues.some(i => i.code === 'INCONSISTENT_COMPLETION' || i.code === 'UNLINKED_CHANGE')) return 'attention';
  if (!reliable || row.issues.length || row.bmadStatus === null) return 'unknown';
  const kind = ticketKind(row.bmadStatus);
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
    inputs: {initiative: {state: 'unknown', path: null}, connection: {state: 'unknown', path: '.mad-openspec/config.json'}, backlog: {state: 'unknown', path: null}, sprintStatus: {state: 'unknown', path: null}},
    summary: {stage: 'unknown', counts: countStories([]), activeStoryIds: [], nextSteps: []}
  };
}

export function summarizeStatus(report: StatusReport, epics: Epic[], statuses: TicketStatuses | null) {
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
  const {connection, initiative} = report.inputs;
  let stage: StatusReport['summary']['stage'];
  const nextSteps: string[] = [];
  if (report.issues.length || report.stories.some(s => s.issues.length)) {
    stage = 'attention';
    nextSteps.push(initiative?.state === 'ambiguous'
      ? 'Select an initiative with mad-openspec connect --initiative <path>.'
      : 'Resolve the reported error and run status again.');
  } else if (initiative?.state === 'unknown') {
    stage = 'unknown';
    nextSteps.push('Install BMAD 7 with mad-openspec setup.');
  } else if (initiative?.state === 'missing') {
    stage = 'planning';
    nextSteps.push('Create a local BMAD 7 initiative.');
  } else if (!counts.total || (counts.done === counts.total && report.epics.some(e => !e.storyIds.length))) {
    stage = 'planning';
    nextSteps.push('Prepare stories in the BMAD 7 initiative.');
  } else if (connection.state !== 'present') {
    stage = 'not-connected';
    nextSteps.push('Connect the initiative with mad-openspec connect.');
  } else if (counts.done === counts.total) {
    stage = 'complete';
  } else {
    stage = activeStoryIds.length ? 'implementation' : 'ready';
    nextSteps.push('Check dependencies with mad-openspec change check --story N.M --json.');
  }
  report.summary = {stage, counts, activeStoryIds, nextSteps};
  return report;
}
