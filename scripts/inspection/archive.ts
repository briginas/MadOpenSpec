import type {StoryLink, TaskCounts} from '../../src/types.ts';
import type {Source, Sources, Table} from './evidence.ts';
import {limits, fail, type Story} from './report.ts';
import type {Warn} from './tickets.ts';

type File = Source<Table>;
type Proof = {
  observations: Source<unknown>[];
  listings: Source<string[]>[];
  files: Map<string, Source<unknown>>;
  checklist?: File;
  deltas: Map<string, {delta: File; main?: Source<void>}>;
  complete: boolean;
  base: string;
};

const spec = /^specs\/(?:[a-z][a-z0-9-]*\/)+spec\.md$/;
const hash = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const record = (value: unknown) => !!value && typeof value === 'object' && !Array.isArray(value);

// Use claims only to distinguish expected directories from regular files.
// Every path component sent to the reader comes from a confined listing.
function directories(keys: string[]) {
  const tree = new Map<string, Set<string>>();
  for (const key of keys) {
    const parts = key.split('/');
    if (parts.length > limits.depth) fail('LIMIT_EXCEEDED');
    let parent = '';
    for (const name of parts) {
      if (!name || name === '.' || name === '..' || /[^\x20-\x7e]|\\/.test(name)) return;
      const children = tree.get(parent) ?? new Set<string>();
      children.add(name);
      tree.set(parent, children);
      parent = parent ? parent + '/' + name : name;
    }
  }
  if (keys.some((key) => tree.has(key))) return;
  return tree;
}

export async function collectArchive(read: Sources, base: string, dir: string, link: StoryLink, marker: File) {
  const hashes = link.receipt?.deltaHashes;
  const proof: Proof = {base, observations: [], listings: [], files: new Map(), deltas: new Map(), complete: false};
  if (!hashes || !record(hashes)) return proof;
  const tree = directories(Object.keys(hashes));
  if (!tree) return proof;

  async function visit(prefix: string): Promise<boolean> {
    const listing = await read.list(prefix ? dir + '/' + prefix : dir);
    proof.observations.push(listing);
    proof.listings.push(listing);
    const expected = tree!.get(prefix);
    if (!expected || !listing.value || listing.value.length !== expected.size) return false;
    for (const name of listing.value) {
      if (!expected.has(name)) return false;
      const key = prefix ? prefix + '/' + name : name;
      if (tree!.has(key)) {
        if (!(await visit(key))) return false;
        continue;
      }
      const path = dir + '/' + key;
      let file: Source<unknown>;
      if (key === '.mad-openspec-link.json') file = marker;
      else if (key === 'tasks.md') file = proof.checklist = await read.file(path, 'SOURCE_UNREADABLE');
      else if (key.startsWith('specs/') && key.endsWith('/spec.md')) {
        if (!spec.test(key)) return false;
        const delta = await read.file(path, 'SOURCE_UNREADABLE');
        file = delta;
        const target = base + key;
        const main =
          link.phase === 'archived' && delta.value && delta.hash === hashes![key] ? await read.raw(target) : undefined;
        proof.deltas.set(target, {delta, main});
        if (main) proof.observations.push(main);
      } else file = await read.raw(path);
      proof.files.set(key, file);
      proof.observations.push(file);
    }
    return true;
  }
  proof.complete = await visit('');
  return proof;
}

function verifiedTree(proof: Proof, link: StoryLink) {
  const receipt = link.receipt;
  const archive = receipt?.archive;
  if (
    !proof.complete ||
    proof.listings.some((source) => source.error) ||
    !receipt ||
    !archive ||
    archive.change !== link.changeId ||
    archive.path !== link.archivePath ||
    archive.archivedAs !== link.archivePath?.split('/').at(-1)
  )
    return false;
  const synced =
    archive.specsUpdated === true ||
    (archive.specsUpdated === false &&
      ['added', 'modified', 'removed', 'renamed'].every((key) => archive.totals?.[key] === 0));
  if (!synced || proof.files.size !== Object.keys(receipt.deltaHashes).length) return false;
  for (const [key, file] of proof.files) if (!file.hash || file.hash !== receipt.deltaHashes[key]) return false;
  return proof.files.has('.mad-openspec-link.json');
}

function verifiedSpecs(proof: Proof, link: StoryLink) {
  const specs = link.receipt?.mainSpecs;
  if (!specs || !record(specs)) return false;
  const entries = Object.entries(specs);
  const pending = link.phase === 'archived';
  if (!entries.length || ((pending || proof.deltas.size) && entries.length !== proof.deltas.size)) return false;
  for (const [path, expected] of entries) {
    if (!path.startsWith(proof.base) || !spec.test(path.slice(proof.base.length))) return false;
    const evidence = proof.deltas.get(path);
    // Historical closed receipts may predate archived deltas.
    if (proof.deltas.size && !evidence?.delta.value) return false;
    if (expected === null ? !evidence?.delta.value?.removalOnly : !hash(expected)) return false;
    if (pending && (!evidence?.main || evidence.main.error || (evidence.main.hash ?? null) !== expected)) return false;
  }
  return true;
}

function counts(file: File | undefined, recorded?: TaskCounts) {
  const total = file?.value?.total;
  if (
    typeof total !== 'number' ||
    total < 1 ||
    file?.value?.completed !== total ||
    recorded?.total !== total ||
    recorded.completed !== total ||
    recorded.remaining !== 0
  )
    return null;
  return {total, completed: total, remaining: 0};
}

export function archiveProgress(story: Story, proof: Proof, link: StoryLink, warn: Warn) {
  const path = story.archivePath!;
  story.workflowState = 'attention';
  const sourceError = proof.observations.some((source) => source.error);
  if (!verifiedTree(proof, link)) {
    if (!sourceError) warn(path, 'RECOVERY_REQUIRED', story);
    return;
  }
  story.tasks = counts(proof.checklist, link.receipt?.tasks);
  if (!story.tasks) {
    if (!proof.checklist?.error) warn(path + '/tasks.md', 'INVALID_TASK_RECEIPT', story);
    return;
  }
  if (!verifiedSpecs(proof, link)) {
    if (!sourceError) warn(path, 'RECOVERY_REQUIRED', story);
    return;
  }
  if (link.phase === 'archived') {
    warn(path, 'BMAD_UPDATE_PENDING', story);
    if (story.bmadStatus !== null) story.closure = 'open';
  } else if (story.bmadStatus !== 'done') {
    if (story.bmadStatus !== null) warn(story.ticket.plan ?? story.ticket.index, 'INCONSISTENT_COMPLETION', story);
  } else {
    story.workflowState = 'done';
    story.closure = 'closed';
  }
}
