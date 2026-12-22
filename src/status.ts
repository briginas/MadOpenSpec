import {compareStoryIds, ticketKind} from './bmad7.ts';
import type {Project, OpenSpec, StatusReport, StatusRow} from './types.ts';
import {readDependencyContext} from './dependencies.ts';
import {asError, problem} from './errors.ts';
import {assertWritablePath} from './project.ts';
import {changeDirectory, verifyMarker} from './create.ts';
import {workflowIssue} from './workflow-links.ts';
import {emptyStatus, summarizeStatus, workflowState} from './status-summary.ts';

export async function collectStatus(project: Project, openspec: OpenSpec, disconnected = false) {
  const report: StatusReport = emptyStatus();
  const context = await readDependencyContext(project, {disconnected});
  const {backlog, registry, statuses} = context;
  report.inputs.connection.state = disconnected ? 'missing' : 'present';
  report.inputs.initiative = context.sources.initiative;
  report.inputs.backlog = context.sources.backlog;
  report.issues.push(...context.extraction.issues, ...context.issues, ...context.unlinked);
  const byId = new Map(backlog.map(story => [story.id, story]));
  for (const id of Object.keys(registry?.stories ?? {})) if (!byId.has(id)) byId.set(id, {id, title: null, missing: true});
  for (const story of [...byId.values()].sort((a, b) => compareStoryIds(a.id, b.id))) {
    const conflict = context.linkIssues.get(story.id);
    const link = conflict ? undefined : registry?.stories[story.id];
    const dependencies = await context.check(story.id);
    const row: StatusRow = {storyId: story.id, epicId: story.id.split('.')[0], workflowState: 'unknown', title: story.title, bmadStatus: null, changeId: link?.changeId ?? null, archivePath: link?.archivePath ?? null, phase: link?.phase ?? null, tasks: null, dependencyState: dependencies.dependencyState, dependsOn: dependencies.dependsOn, blockedBy: dependencies.blockedBy, issues: []};
    if (story.ticket) row.ticket = story.ticket;
    if (dependencies.epicGates) row.epicGates = dependencies.epicGates;
    if (conflict) row.issues.push(conflict);
    if (story.missing) row.issues.push({code: 'MISSING_STORY', message: 'The linked story is missing from the backlog'});
    if (statuses) {
      try {
        const {key, status} = statuses.story(story.id);
        row.bmadStatus = status;
        if (ticketKind(row.bmadStatus) === 'unknown') row.issues.push({code: 'UNKNOWN_BMAD_STATUS', message: `Unknown BMAD status: ${row.bmadStatus}`});
        if (link && (key !== link.statusKey || link.source !== story.ticket?.index)) row.issues.push({code: 'CHANGE_CONFLICT', message: 'The link source or status key changed'});
      } catch (caught) {const error = asError(caught);row.issues.push(problem(error));}
    }
    if (link) {
      try {
        if (['archived', 'closed'].includes(link.phase)) {
          row.tasks = await context.checkArchive(story.id, link);
        } else {
          const directory = await assertWritablePath(project.root, changeDirectory(project, link.changeId));
          await verifyMarker(project, story.id, link, directory);
          if (link.phase === 'active') {
            await openspec.status(link.changeId);
            const tasks = await openspec.tasks(link.changeId);
            row.tasks = {total: tasks.total, completed: tasks.completed, remaining: tasks.remaining};
            if (tasks.total === 0) row.issues.push({code: 'EMPTY_TASKS', message: 'The task list is empty'});
          }
        }
      } catch (caught) {const error = asError(caught);row.issues.push(problem(error));}
      const issue = workflowIssue(link, row.bmadStatus);
      if (issue) row.issues.push(issue);
    }
    row.workflowState = workflowState(row, registry !== null && context.sources.backlog.state === 'present');
    if (story.ticket && row.issues.length && row.dependencyState === 'ready') row.dependencyState = 'unknown';
    row.issues.push(...dependencies.issues.filter(issue => issue.storyId !== story.id || !row.issues.some(existing => existing.code === issue.code && existing.path === issue.path)));
    report.stories.push(row);
  }
  const changed = await context.verifyUnchanged();
  report.issues.push(...changed);
  if (changed.length) for (const row of report.stories) {
    row.workflowState = 'unknown';
    if (row.dependencyState !== 'invalid') row.dependencyState = 'unknown';
    row.issues.push(...changed);
  }
  if (changed.some(i => i.path === report.inputs.backlog.path)) report.inputs.backlog.state = 'unknown';
  return summarizeStatus(report, context.epics, statuses);
}
