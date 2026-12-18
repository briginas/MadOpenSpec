import type {Issue} from './types.ts';

export interface MigrationReport {
  schemaVersion: 1;
  action: 'begin' | 'finish' | 'abort' | null;
  dryRun: boolean;
  initiative: string | null;
  mappings: {
    storyId: string;
    statusKey: string;
    ticketId: string;
    index: string | null;
    changeId: string | null;
    sourceStatus?: string;
    targetStatus?: string;
    dependencyState?: string;
  }[];
  files: string[];
  issues: Issue[];
  nextSteps: string[];
}

export function formatMigration(report: MigrationReport, json: boolean) {
  if (json) return JSON.stringify(report, null, 2) + '\n';
  const actions = {begin: 'подготовка', finish: 'завершение', abort: 'отмена'};
  const lines = ['Миграция BMAD 6 → 7' + (report.action ? ' · ' + actions[report.action] : '') +
    (report.dryRun ? ' · предпросмотр' : '')];
  if (report.initiative) lines.push('Инициатива: ' + report.initiative);
  for (const row of report.mappings) {
    const target = row.index ?? 'ожидает проверки';
    lines.push(`${row.storyId} (${row.statusKey}) → ${row.ticketId} (${target})` +
      [row.changeId,row.sourceStatus,row.targetStatus,row.dependencyState].filter(Boolean).map(s=>' · '+s).join(''));
  }
  if (report.files.length) lines.push('Затронутые файлы:', ...report.files.map(file => '  ' + file));
  for (const issue of report.issues) {
    const where = [issue.storyId, issue.path].filter(Boolean).join(' · ');
    lines.push(`${issue.code}: ${issue.message}` + (where ? ' (' + where + ')' : ''));
  }
  return [...lines, ...report.nextSteps].join('\n') + '\n';
}
