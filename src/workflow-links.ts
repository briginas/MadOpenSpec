import path from 'node:path';
import {readdir} from 'node:fs/promises';
import {asError} from './errors.ts';
import {assertWritablePath} from './paths.ts';
import type {Issue, Project, Registry, StoryLink} from './types.ts';

export function workflowIssue(link: StoryLink, status: string | null): Issue | undefined {
  switch (link.phase) {
    case 'creating':
      return {code: 'CREATE_INCOMPLETE', message: 'Creation is incomplete. Retry create with the original JSON'};
    case 'archiving':
    case 'recovery-required':
      return {code: 'RECOVERY_REQUIRED', message: 'Check the archive result. The delta will not be applied again'};
    case 'archived':
      return {code: 'BMAD_UPDATE_PENDING', message: `Change archived. Resolve the BMAD error and retry mad-openspec change close ${link.changeId}`};
    case 'closed':
      if (status !== 'done') return {code: 'INCONSISTENT_COMPLETION', message: 'The closed change conflicts with the BMAD status'};
      break;
    case 'active':
      if (status === 'done') return {code: 'INCONSISTENT_COMPLETION', message: 'BMAD reports done but the linked change is still open'};
  }
}

// A missing registry entry alone cannot establish that BMAD owns completion.
export async function unlinkedChanges(project: Project, registry: Registry) {
  const changes = path.resolve(project.root, project.config.openspec.root, 'openspec/changes');
  const issues = [];
  for (const archived of [false, true]) {
    const directory = archived ? path.join(changes, 'archive') : changes;
    const pattern = archived ? /^\d{4}-\d{2}-\d{2}-story-(\d+)-(\d+)$/ : /^story-(\d+)-(\d+)$/;
    let entries;
    try {
      await assertWritablePath(project.root, directory);
      entries = await readdir(directory);
    } catch (error) {
      if (asError(error).code === 'ENOENT') continue;
      throw error;
    }
    for (const entry of entries.sort()) {
      const match = pattern.exec(entry);
      if (!match) continue;
      const storyId = match[1] + '.' + match[2];
      const link = registry.stories[storyId];
      const relative = path.relative(project.root, path.join(directory, entry));
      if (archived ? link?.archivePath === relative : link?.changeId === entry && !link.archivePath) continue;
      issues.push({code: 'UNLINKED_CHANGE', message: `Unverified link: ${relative}`, storyId, path: relative});
    }
  }
  return issues;
}
