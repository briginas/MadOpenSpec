import type {OpenSpec, Project} from './types.ts';
import {changeDirectory, verifyMarker} from './create.ts';
import {CliError} from './errors.ts';
import {readDependencyContext} from './dependencies.ts';

export async function storyProgress(project: Project, storyId: string, openspec: OpenSpec): Promise<string> {
  const context = await readDependencyContext(project);
  const issue = context.linkIssues.get(storyId) ?? context.extraction.issues[0] ?? context.issues[0];
  if (issue) throw new CliError(issue.code, issue.message);
  const link = context.registry?.stories[storyId];
  if (!link) throw new CliError('UNLINKED_STORY', `Story ${storyId} is not linked to an OpenSpec change`);
  if (link.phase !== 'active') throw new CliError('CHANGE_NOT_ACTIVE', `Change ${link.changeId} is in phase ${link.phase}`);
  await verifyMarker(project, storyId, link, changeDirectory(project, link.changeId));
  const {tasks, completed, total} = await openspec.tasks(link.changeId);
  if (!total) throw new CliError('EMPTY_TASKS', 'The task list is empty');

  if ((await context.verifyUnchanged(storyId)).length) throw new CliError('SOURCE_CHANGED', 'The BMAD source changed');
  const current = tasks.findIndex(task => !task.done);
  const rows = tasks.map((task, index) => {
    const marker = task.done ? '✓' : index === current ? '→' : '○';
    return `${marker} ${task.description}`;
  });
  return `Story ${storyId} progress · ${completed} of ${total} complete\n\n${rows.join('\n')}\n`;
}
