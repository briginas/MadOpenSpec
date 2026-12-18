import {bmad6} from './bmad.ts';
import {bmad7} from './bmad7.ts';
import type {BmadConfig, DependencyStory, Epic, Project, StatusSource, Story, StoryLink} from './types.ts';

export interface BmadStatuses {
  story(id: string): {key: string; status: string};
  epic(id: string): string | null;
}

export interface BmadBacklog {
  backlog: Story[];
  epics: Epic[];
  declarations: DependencyStory[];
}

export interface BmadReader {
  readonly version: string;
  epicId(storyId: string): string;
  statusKind(status: string): 'not-started' | 'in-progress' | 'done' | 'attention' | 'unknown';
}

export function readerFor(project: Project): BmadReader {
  return project.config.bmad.initiative ? bmad7 : bmad6;
}

type CompletionTarget = Pick<StoryLink, 'statusKey' | 'storyFile'>;

// Document operations only. The caller owns snapshots, readiness, locks and archive evidence.
export interface BmadAdapter extends BmadReader {
  readonly configFiles: readonly string[];
  validateManifest(text: string): void;
  resolveConfig(root: string): Promise<BmadConfig>;
  findDocument(root: string, config: BmadConfig, role: 'epics' | 'sprintStatus'): Promise<StatusSource>;
  sources(project: Project): {backlog: string; status: string; manifest: string};
  readBacklog(file: string): Promise<Story[]>;
  parseBacklog(raw: string, source: string, allowEmpty: boolean): BmadBacklog;
  readStatuses(file: string): Promise<BmadStatuses>;
  parseStatuses(raw: string, source: string): BmadStatuses;
  statusKind(status: string): 'not-started' | 'in-progress' | 'done' | 'unknown';
  completionPending(project: Project, target: CompletionTarget): Promise<boolean>;
  completeStory(project: Project, target: CompletionTarget): Promise<void>;
}

export function compareStoryIds(a: string, b: string) {
  return a.localeCompare(b, 'en', {numeric: true});
}

export {bmad6 as bmad, bmad7};
