import type {WorkflowState, DependencyState, Phase} from '../../src/types.ts';

export const diagnostics = {
  UNSUPPORTED_PLATFORM: 'This host or filesystem has not qualified for inspection.',
  READER_UNAVAILABLE: 'Verify the installed inspection reader and try again.',
  UNSAFE_PATH: 'Inspection rejected an unsafe path or file type.',
  SOURCE_CHANGED: 'Project evidence changed during inspection. Retry with a stable project.',
  SOURCE_UNREADABLE: 'Required project evidence could not be read.',
  INVALID_CONFIG: 'Check the saved connection and local project configuration.',
  CHANGE_CONFLICT: 'Check the ticket identity, change location and link marker.',
  UNLINKED_CHANGE: 'A change or migration claim has no verified registry link.',
  EMPTY_TASKS: 'The active checklist contains no tasks.',
  CREATE_INCOMPLETE: 'Change creation is incomplete.',
  INCONSISTENT_COMPLETION: 'The ticket status conflicts with the change phase.',
  BMAD_UPDATE_PENDING: 'The archive is verified. The plan or final registry update is pending.',
  INVALID_TASK_RECEIPT: 'The archived checklist and completed task counts do not agree.',
  RECOVERY_REQUIRED: 'The archive outcome cannot be verified. Preserve the recovery evidence.',
  INVALID_REGISTRY: 'Check the link registry and saved connection.',
  INVALID_BACKLOG: 'The selected ticket index could not be verified.',
  INVALID_TICKET_SOURCE: 'Check the indexed ticket and its matching sources.',
  DEPENDENCY_CYCLE: 'The declared prerequisites form a cycle.',
  DEPENDENCY_SELF_REFERENCE: 'A prerequisite refers to itself.',
  DEPENDENCY_STATE_UNKNOWN: 'Check the structured prerequisite declarations.',
  DEPENDENCY_STORY_MISSING: 'A declared prerequisite could not be found.',
  DEPENDENCY_DUPLICATE: 'A prerequisite is declared more than once.',
  MIGRATION_PENDING: 'Preserve the journal and backups. Recover with the CLI that began migration.',
  SETUP_RECOVERY_REQUIRED: 'Restore the interrupted profile with the original CLI.',
  BMAD6_UNSUPPORTED: 'A new BMAD 6 migration requires a connected project and MadOpenSpec 0.5.1.',
  SETUP_CONFLICT: 'Check the setup receipt and installed module versions.',
  UNSUPPORTED_STORE: 'Inspection requires a local repository ticket store.',
  UNSUPPORTED_SCHEMA: 'Inspection requires the built-in local spec-driven schema.',
  VERSION_MISMATCH:
    'Use a qualified CLI for this project pin or preview mad-openspec update --dry-run in a trusted project.',
  LIMIT_EXCEEDED: 'Inspection exceeded a resource limit.',
} as const;

export type Code = keyof typeof diagnostics;
export class Failure extends Error {
  readonly code: Code;
  constructor(code: Code) {
    super(diagnostics[code]);
    this.code = code;
  }
}
export function fail(code: Code): never {
  throw new Failure(code);
}
export type Issue = {code: Code; message: string; path?: string; storyId?: string; chain?: string[]};
type Input = {path: string | null; state: 'present' | 'missing' | 'unknown' | 'ambiguous' | 'invalid'};
export type Epic = {
  epicId: string;
  epicSlug: string;
  title: string | null;
  bmadStatus: string | null;
  storyIds: string[];
};
export type Story = {
  storyId: string;
  epicId: string;
  title: string | null;
  bmadStatus: string | null;
  ticket: {
    initiative: string;
    epicSlug: string;
    entryId: string;
    index: string;
    leaf: string | null;
    plan: string | null;
    planStatus: string | null;
  };
  linkState: 'linked' | 'unlinked' | 'unknown';
  changeId: string | null;
  phase: Phase | null;
  archivePath: string | null;
  tasks: {total: number; completed: number; remaining: number} | null;
  closure: 'open' | 'closed' | 'unknown';
  workflowState: WorkflowState;
  dependencyState: DependencyState;
  dependsOn: string[] | null;
  epicGates: string[] | null;
  blockedBy: {
    type?: 'epic';
    storyId: string;
    title: string | null;
    bmadStatus: string | null;
    phase: Phase | null;
    chain: string[];
  }[];
  issues: Issue[];
};
export type Report = {
  kind: 'initiative-inspection';
  schemaVersion: 1;
  availability: 'complete' | 'not-connected' | 'partial' | 'unavailable';
  inputs: Record<'connection' | 'initiative' | 'backlog', Input>;
  epics: Epic[];
  stories: Story[];
  issues: Issue[];
};

export const configPath = '.mad-openspec/config.json';

export function report(initiative: string | null, error?: Code): Report {
  const unknown = {path: null, state: 'unknown'} as const;
  return {
    kind: 'initiative-inspection',
    schemaVersion: 1,
    availability: error ? 'unavailable' : initiative ? 'complete' : 'not-connected',
    inputs: {
      connection: error ? unknown : {path: configPath, state: initiative ? 'present' : 'missing'},
      initiative: initiative && !error ? {path: initiative, state: 'present'} : unknown,
      backlog: initiative && !error ? {path: initiative + '/tickets/tickets.toml', state: 'present'} : unknown,
    },
    epics: [],
    stories: [],
    issues: error ? [{code: error, message: diagnostics[error]}] : [],
  };
}

export const limits = Object.freeze({
  requests: 1024,
  file: 1024 * 1024,
  bytes: 16 * 1024 * 1024,
  entries: 4096,
  depth: 32,
  nodes: 100000,
  graph: 100000,
  output: 4 * 1024 * 1024,
  milliseconds: 5000,
});
export class Budget {
  private remaining = {...limits} as Record<keyof typeof limits, number>;
  charge(key: 'bytes' | 'entries' | 'nodes' | 'graph' | 'output', count: number) {
    if (!Number.isSafeInteger(count) || count < 0 || (this.remaining[key] -= count) < 0) fail('LIMIT_EXCEEDED');
  }
}

export async function response(
  inspect: () => Promise<Report>,
  max: number = limits.output,
  deadline = performance.now() + limits.milliseconds,
) {
  try {
    if (performance.now() >= deadline) fail('LIMIT_EXCEEDED');
    const result = await inspect();
    const json = JSON.stringify(result);
    if (Buffer.byteLength(json) + 1 > max || performance.now() >= deadline) fail('LIMIT_EXCEEDED');
    return {exit: result.availability === 'partial' || result.availability === 'unavailable' ? 1 : 0, json};
  } catch (error) {
    const code =
      performance.now() >= deadline ? 'LIMIT_EXCEEDED' : error instanceof Failure ? error.code : 'READER_UNAVAILABLE';
    return {exit: 1, json: JSON.stringify(report(null, code))};
  }
}
