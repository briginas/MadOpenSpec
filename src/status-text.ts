import type {Issue, StatusReport, StatusRow, WorkflowState} from './types.ts';
import {CliError} from './errors.ts';

type Tone = 'blue' | 'green' | 'yellow' | 'red';
const ansi = {blue: 34, green: 32, yellow: 33, red: 31};
const states: Record<WorkflowState, {label: string; count: string; tone?: Tone}> = {
  prepared: {label: 'подготовлена', count: 'подготовлены', tone: 'blue'},
  'in-progress': {label: 'в работе', count: 'в работе', tone: 'blue'},
  'tasks-complete': {label: 'задачи выполнены, ожидает закрытия', count: 'ожидают закрытия', tone: 'blue'},
  'not-started': {label: 'не начата', count: 'не начаты'},
  done: {label: 'закрыта', count: 'закрыты', tone: 'green'},
  attention: {label: 'требует внимания', count: 'требуют внимания', tone: 'red'},
  unknown: {label: 'состояние неизвестно', count: 'состояние неизвестно', tone: 'yellow'}
};
const stages: Record<StatusReport['summary']['stage'], string> = {
  unknown: 'не определён', planning: 'планирование', 'not-connected': 'backlog не подключён',
  ready: 'выбор истории', implementation: 'есть открытые истории', complete: 'все истории закрыты', attention: 'требует внимания'
};
const sources = {present: 'есть', missing: 'отсутствует', unknown: 'не определено', ambiguous: 'несколько кандидатов', invalid: 'ошибка чтения или формата'};

function ticketDetails(row: StatusRow) {
  const ticket = row.ticket;
  return ticket ? ' · BMAD: ' + row.bmadStatus + ' · ' + (ticket.leaf ?? ticket.index) + ' · ' + (ticket.plan ?? 'без плана') : '';
}

export function formatEpicProgress(report: StatusReport, epicId: string, justClosed?: string) {
  if (report.inputs.backlog.state !== 'present') {
    const issue = report.issues.find(issue => issue.path === report.inputs.backlog.path) ?? report.issues[0];
    throw new CliError(issue?.code ?? 'BACKLOG_UNAVAILABLE', issue?.message ?? 'Список историй эпика недоступен');
  }
  const epic = report.epics.find(item => item.epicId === epicId);
  if (!epic) throw new CliError('EPIC_NOT_FOUND', `Эпик ${epicId} отсутствует в backlog`);
  const stories = report.stories.filter(row => row.epicId === epicId);
  if (justClosed && !stories.some(row => row.storyId === justClosed && row.phase === 'closed' && row.workflowState === 'done')) {
    throw new CliError('CLOSURE_UNCONFIRMED', `Не удалось подтвердить закрытие истории ${justClosed}`);
  }
  const lines = [`Прогресс по эпику ${epicId} — ${epic.title ?? '(название неизвестно)'} · закрыто ${epic.counts.done} из ${epic.counts.total}`, ''];
  if (report.inputs.initiative?.path) lines.unshift('Инициатива: ' + report.inputs.initiative.path);
  if (!stories.length) lines.push('Историй пока нет.');
  for (const row of stories) {
    const state = row.workflowState;
    const title = `${row.storyId} ${row.title ?? '(название неизвестно)'}` + ticketDetails(row);
    if (state === 'done') {
      lines.push(`✓ ${title}${row.storyId === justClosed ? ' — закрыта сейчас' : ''}`);
      continue;
    }
    const details = [states[state].label];
    if (row.tasks) details.push(`задачи ${row.tasks.completed}/${row.tasks.total}`);
    if (row.dependencyState === 'blocked') details.push(`ожидает ${row.blockedBy.map(story => story.storyId).join(', ')}`);
    if (row.dependencyState === 'unknown') details.push('зависимости неизвестны');
    if (row.dependencyState === 'invalid') details.push('ошибка зависимостей');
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
  return errors.size ? ['', label('Ошибки'), ...errors] : [];
}

export function formatStatus(report: StatusReport, {overview = false, color = false} = {}) {
  const label = (value: string, tone?: Tone) => color && tone ? `\x1b[${ansi[tone]}m${value}\x1b[39m` : value;
  const {counts, activeStoryIds, stage, nextSteps} = report.summary;
  const openIds = new Set(activeStoryIds);
  const lines: string[] = [];
  const countParts = [`Эпиков: ${report.epics.length}`, `историй: ${counts.total}`];
  for (const state of Object.keys(states) as WorkflowState[]) {
    if (counts[state]) countParts.push(`${label(states[state].count, states[state].tone)}: ${counts[state]}`);
  }
  const initiative = report.inputs.initiative;
  if (initiative) lines.push('Инициатива: ' + (initiative.path ?? sources[initiative.state]));
  lines.push(countParts.join(' · '));
  if (overview || stage !== 'implementation') lines.push(`Этап: ${stages[stage]}`);
  if (overview || report.inputs.connection.state !== 'present' || report.inputs.backlog.state !== 'present') {
    for (const [key, title] of [['connection', 'Подключение'], ['backlog', 'Backlog']] as const) {
      const source = report.inputs[key];
      lines.push(`${title}: ${sources[source.state]}${source.path ? ` (${source.path})` : ''}${source.candidates?.length ? ` — ${source.candidates.join(', ')}` : ''}`);
    }
    if (report.inputs.backlog.state !== 'present') lines.push('Список историй может быть неполным.');
  }

  function storyDetails(row: StatusRow) {
    const state = states[row.workflowState];
    const parts = [label(state.label, state.tone)];
    if (row.changeId) parts.push(row.changeId);
    if (row.tasks) parts.push(`задачи ${row.tasks.completed}/${row.tasks.total}`);
    else if (row.changeId) parts.push('число задач неизвестно');
    switch (row.dependencyState) {
      case 'blocked':
        parts.push(label('ожидает', 'yellow') + ' ' + row.blockedBy.map(blocker => blocker.storyId).join(', '));
        break;
      case 'unknown':
        parts.push(label('зависимости неизвестны', 'yellow'));
        break;
      case 'invalid':
        parts.push(label('ошибка зависимостей', 'red'));
        break;
      case 'ready':
        if (openIds.has(row.storyId)) {
          const deps = [...row.dependsOn ?? [], ...row.epicGates ?? []];
          parts.push(deps.length ? `зависимости выполнены: ${deps.join(', ')}` : 'прямых зависимостей нет');
        }
    }
    return parts.join(' · ') + ticketDetails(row);
  }

  if (overview) {
    lines.push(`Открытые истории: ${activeStoryIds.join(', ') || 'нет по доступным данным'}`);
    const byId = new Map(report.stories.map(row => [row.storyId, row]));
    for (const epic of report.epics) {
      lines.push('', `Эпик ${epic.epicId} — ${epic.title ?? '(название неизвестно)'} · закрыто ${epic.counts.done}/${epic.counts.total}${epic.bmadStatus ? ` · BMAD: ${epic.bmadStatus}` : ''}`);
      if (!epic.storyIds.length) lines.push('  Историй пока нет.');
      for (const id of epic.storyIds) {
        const row = byId.get(id)!;
        lines.push(`  ${id}  ${row.title ?? '(название неизвестно)'} — ${storyDetails(row)}`);
      }
    }
  } else if (openIds.size) {
    lines.push('', 'Открытые истории');
    for (const row of report.stories) {
      if (openIds.has(row.storyId)) lines.push(`  ${row.storyId}  ${row.title ?? '(название неизвестно)'}`, `       ${storyDetails(row)}`);
    }
  }

  lines.push(...diagnostics(report, text => label(text, 'red')));
  if (nextSteps.length) lines.push('', ...nextSteps.map(step => `Далее: ${step}`));
  return `${lines.join('\n')}\n`;
}
