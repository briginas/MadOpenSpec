import type {Issue, StatusReport, StatusRow, WorkflowState} from './types.ts';
import {CliError} from './errors.ts';

type Tone = 'blue' | 'green' | 'yellow' | 'red';
const ansi = {blue: 34, green: 32, yellow: 33, red: 31};
const states: Record<WorkflowState, {label: string; count: string; tone?: Tone}> = {
  prepared: {label: 'prepared', count: 'Prepared', tone: 'blue'},
  'in-progress': {label: 'in progress', count: 'In progress', tone: 'blue'},
  'tasks-complete': {label: 'all tasks complete, awaiting closure', count: 'Awaiting closure', tone: 'blue'},
  'not-started': {label: 'not started', count: 'Not started'},
  done: {label: 'closed', count: 'Closed', tone: 'green'},
  attention: {label: 'needs attention', count: 'Needs attention', tone: 'red'},
  unknown: {label: 'unknown state', count: 'Unknown state', tone: 'yellow'}
};
const stages: Record<StatusReport['summary']['stage'], string> = {
  unknown: 'Unknown', planning: 'Planning', 'not-connected': 'Backlog disconnected',
  ready: 'Select a story', implementation: 'Open stories', complete: 'All stories closed', attention: 'Needs attention'
};
const sources = {present: 'present', missing: 'missing', unknown: 'unknown', ambiguous: 'multiple candidates', invalid: 'read or format error'};

function ticketDetails(row: StatusRow) {
  const ticket = row.ticket;
  return ticket ? ' · BMAD: ' + row.bmadStatus + ' · ' + (ticket.leaf ?? ticket.index) + ' · ' + (ticket.plan ?? 'no plan') : '';
}

export function formatEpicProgress(report: StatusReport, epicId: string, justClosed?: string) {
  if (report.inputs.backlog.state !== 'present') {
    const issue = report.issues.find(issue => issue.path === report.inputs.backlog.path) ?? report.issues[0];
    throw new CliError(issue?.code ?? 'BACKLOG_UNAVAILABLE', issue?.message ?? 'The epic story list is unavailable');
  }
  const epic = report.epics.find(item => item.epicId === epicId);
  if (!epic) throw new CliError('EPIC_NOT_FOUND', `Epic ${epicId} is missing from the backlog`);
  const stories = report.stories.filter(row => row.epicId === epicId);
  if (justClosed && !stories.some(row => row.storyId === justClosed && row.phase === 'closed' && row.workflowState === 'done')) {
    throw new CliError('CLOSURE_UNCONFIRMED', `Could not verify closure of story ${justClosed}`);
  }
  const lines = [`Epic ${epicId} — ${epic.title ?? '(unknown title)'} · ${epic.counts.done} of ${epic.counts.total} closed`, ''];
  if (report.inputs.initiative?.path) lines.unshift('Initiative: ' + report.inputs.initiative.path);
  if (!stories.length) lines.push('No stories yet.');
  for (const row of stories) {
    const state = row.workflowState;
    const title = `${row.storyId} ${row.title ?? '(unknown title)'}` + ticketDetails(row);
    if (state === 'done') {
      lines.push(`✓ ${title}${row.storyId === justClosed ? ' — just closed' : ''}`);
      continue;
    }
    const details = [states[state].label];
    if (row.tasks) details.push(`tasks ${row.tasks.completed}/${row.tasks.total}`);
    if (row.dependencyState === 'blocked') details.push(`waiting for ${row.blockedBy.map(story => story.storyId).join(', ')}`);
    if (row.dependencyState === 'unknown') details.push('unknown dependencies');
    if (row.dependencyState === 'invalid') details.push('dependency error');
    lines.push(`${state === 'in-progress' ? '→' : '○'} ${title} — ${details.join(', ')}`);
  }
  lines.push(...diagnostics(report));
  return lines.join('\n') + '\n';
}

function diagnostics(report: StatusReport, label = (text: string) => text) {
  const errors = new Set<string>();
  function addIssue(issue: Issue, storyId?: string) {
    const owner = issue.storyId ?? storyId;
    const location = issue.path ? ` (${issue.path}${issue.line ? `:${issue.line}` : ''})` : '';
    errors.add(`  ${owner ? `${owner}  ` : ''}${label(issue.code)}: ${issue.message}${location}`);
  }
  for (const issue of report.issues) addIssue(issue);
  for (const row of report.stories) for (const issue of row.issues) addIssue(issue, row.storyId);
  return errors.size ? ['', label('Errors'), ...errors] : [];
}

export function formatStatus(report: StatusReport, {overview = false, color = false} = {}) {
  const label = (value: string, tone?: Tone) => color && tone ? `\x1b[${ansi[tone]}m${value}\x1b[39m` : value;
  const {counts, activeStoryIds, stage, nextSteps} = report.summary;
  const openIds = new Set(activeStoryIds);
  const lines: string[] = [];
  const countParts = [`Epics: ${report.epics.length}`, `Stories: ${counts.total}`];
  for (const state of Object.keys(states) as WorkflowState[]) {
    if (counts[state]) countParts.push(`${label(states[state].count, states[state].tone)}: ${counts[state]}`);
  }
  const initiative = report.inputs.initiative;
  if (initiative) lines.push('Initiative: ' + (initiative.path ?? sources[initiative.state]));
  lines.push(countParts.join(' · '));
  if (overview || stage !== 'implementation') lines.push(`Stage: ${stages[stage]}`);
  if (overview || report.inputs.connection.state !== 'present' || report.inputs.backlog.state !== 'present') {
    for (const [key, title] of [['connection', 'Connection'], ['backlog', 'Backlog']] as const) {
      const source = report.inputs[key];
      lines.push(`${title}: ${sources[source.state]}${source.path ? ` (${source.path})` : ''}${source.candidates?.length ? ` — ${source.candidates.join(', ')}` : ''}`);
    }
    if (report.inputs.backlog.state !== 'present') lines.push('The story list may be incomplete.');
  }

  function storyDetails(row: StatusRow) {
    const state = states[row.workflowState];
    const parts = [label(state.label, state.tone)];
    if (row.changeId) parts.push(row.changeId);
    if (row.tasks) parts.push(`tasks ${row.tasks.completed}/${row.tasks.total}`);
    else if (row.changeId) parts.push('task count unknown');
    switch (row.dependencyState) {
      case 'blocked':
        parts.push(label('waiting for', 'yellow') + ' ' + row.blockedBy.map(blocker => blocker.storyId).join(', '));
        break;
      case 'unknown':
        parts.push(label('unknown dependencies', 'yellow'));
        break;
      case 'invalid':
        parts.push(label('dependency error', 'red'));
        break;
      case 'ready':
        if (openIds.has(row.storyId)) {
          const deps = [...row.dependsOn ?? [], ...row.epicGates ?? []];
          parts.push(deps.length ? `dependencies satisfied: ${deps.join(', ')}` : 'no direct dependencies');
        }
    }
    return parts.join(' · ') + ticketDetails(row);
  }

  if (overview) {
    lines.push(`Open stories: ${activeStoryIds.join(', ') || 'none in the available data'}`);
    const byId = new Map(report.stories.map(row => [row.storyId, row]));
    for (const epic of report.epics) {
      lines.push('', `Epic ${epic.epicId} — ${epic.title ?? '(unknown title)'} · closed ${epic.counts.done}/${epic.counts.total}${epic.bmadStatus ? ` · BMAD: ${epic.bmadStatus}` : ''}`);
      if (!epic.storyIds.length) lines.push('  No stories yet.');
      for (const id of epic.storyIds) {
        const row = byId.get(id)!;
        lines.push(`  ${id}  ${row.title ?? '(unknown title)'} — ${storyDetails(row)}`);
      }
    }
  } else if (openIds.size) {
    lines.push('', 'Open stories');
    for (const row of report.stories) {
      if (openIds.has(row.storyId)) lines.push(`  ${row.storyId}  ${row.title ?? '(unknown title)'}`, `       ${storyDetails(row)}`);
    }
  }

  lines.push(...diagnostics(report, text => label(text, 'red')));
  if (nextSteps.length) lines.push('', ...nextSteps.map(step => `Next: ${step}`));
  return `${lines.join('\n')}\n`;
}
