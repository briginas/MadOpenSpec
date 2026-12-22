import {guardUpgrade} from './upgrade-guard.ts';
import {asError, CliError} from './errors.ts';
import {withoutFences} from './markdown.ts';
import type {Project, StoryLink, OpenSpec, Hashes, TaskCounts} from './types.ts';
import path from 'node:path';
import {readFile, readdir, realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertWritablePath, loadProject, isWithin} from './project.ts';
import {readRegistry, writeRegistry, withProjectLock, canonicalHash} from './state.ts';
import {ticketForWrite, prepareTicketCompletion} from './bmad7-write.ts';
import {changeDirectory, verifyMarker, exists} from './create.ts';
import {workflowIssue} from './workflow-links.ts';
import {archiveSynced, countArchivedTasks} from './openspec.ts';

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
async function hashFile(project: Project, file: string) {
  await assertWritablePath(project.root, file);
  try {return digest(await readFile(file));} catch (caught) {const error = asError(caught);if (error.code === 'ENOENT') return null; throw error;}
}
export async function treeHashes(project: Project, directory: string, prefix = '', visit?: (relative: string, bytes: Buffer) => void): Promise<Record<string, string>> {
  await assertWritablePath(project.root, directory);
  const hashes: Record<string, string> = {};
  for (const entry of (await readdir(path.join(directory, prefix), {withFileTypes: true})).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = path.join(prefix, entry.name);
    const file = await assertWritablePath(directory, relative);
    if (entry.isSymbolicLink()) throw new CliError('UNSAFE_PATH', 'Remove symbolic links from the change before archiving', {path: file});
    if (entry.isDirectory()) Object.assign(hashes, await treeHashes(project, directory, relative, visit));
    else if (entry.isFile()) {
      const bytes = await readFile(file);
      hashes[relative] = digest(bytes);
      visit?.(relative, bytes);
    }
    else throw new CliError('UNSAFE_PATH', 'Unsupported file type in the change', {path: file});
  }
  return hashes;
}
async function mainHashes(project: Project, paths: string[]) {
  const hashes: Hashes = {};
  for (const relative of paths) hashes[relative] = await hashFile(project, path.resolve(project.root, relative));
  return hashes;
}
const recovery = () => new CliError('RECOVERY_REQUIRED', 'Cannot verify the archive result. Check the archive, main specs and .mad-openspec records. The delta will not be applied again.');

async function mainSpecPath(project: Project, relative: string) {
  const openspecDir = await realpath(path.resolve(project.root, project.config.openspec.root, 'openspec'));
  const specsDir = path.join(openspecDir, 'specs');
  const file = await assertWritablePath(project.root, path.resolve(specsDir, relative));
  if (await exists(specsDir)) {
    if (await realpath(specsDir) !== specsDir) throw new CliError('UNSAFE_PATH', 'Main specs must be inside openspec/specs');
    await assertWritablePath(specsDir, file);
  }
  return file;
}

const specPattern = /^[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*\/spec\.md$/;
const requiresMain = (delta: string) => !/^## REMOVED Requirements\s*$/m.test(delta) ||
  /^## (?:ADDED|MODIFIED|RENAMED) Requirements\s*$/m.test(delta);

async function verifyArchiveFiles(project: Project, directory: string, hashes: Hashes, mainSpecs: Hashes, tasks: TaskCounts, checkMain: boolean) {
  const specsRoot = path.join(project.config.openspec.root, 'openspec/specs');
  const expected = new Map<string, boolean>();
  let taskText = '';
  const actual = await treeHashes(project, directory, '', (relative, bytes) => {
    if (relative === 'tasks.md') taskText = bytes.toString('utf8');
    const parts = relative.split(path.sep);
    if (parts[0] !== 'specs' || parts.at(-1) !== 'spec.md') return;
    if (!specPattern.test(parts.slice(1).join('/'))) throw recovery();
    expected.set(path.join(specsRoot, ...parts.slice(1)), requiresMain(withoutFences(bytes.toString('utf8'))));
  });
  if (canonicalHash(actual) !== canonicalHash(hashes)) throw recovery();

  const counts = await countArchivedTasks(taskText);
  if (!tasks || counts.total < 1 || counts.completed !== counts.total ||
      tasks.total !== counts.total || tasks.completed !== counts.completed || tasks.remaining !== 0)
    throw new CliError('INVALID_TASK_RECEIPT', 'Task counts do not match the archived checklist');

  if (!mainSpecs || typeof mainSpecs !== 'object' || Array.isArray(mainSpecs)) throw recovery();
  const keys = Object.keys(mainSpecs);
  // Older closed receipts may predate archived deltas. They can never authorize a pending write.
  if (!keys.length || ((checkMain || expected.size > 0) && keys.length !== expected.size)) throw recovery();
  for (const key of keys) {
    const relative = path.relative(specsRoot, key);
    if (!specPattern.test(relative.split(path.sep).join('/')) || key !== path.join(specsRoot, relative)) throw recovery();
    if (expected.size && !expected.has(key)) throw recovery();
    const hash = mainSpecs[key];
    if (hash === null ? expected.get(key) !== false : typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) throw recovery();
    if (checkMain && await hashFile(project, await mainSpecPath(project, relative)) !== hash) throw recovery();
  }
}

export async function verifyReceipt(project: Project, storyId: string, link: StoryLink, {checkMain = true} = {}) {
  const receipt = link.receipt;
  if (!receipt?.archive || receipt.archive.change !== link.changeId || !archiveSynced(receipt.archive) ||
      receipt.archive.path !== link.archivePath || !receipt.deltaHashes || !link.archivePath) throw recovery();
  const directory = await assertWritablePath(project.root, link.archivePath);
  const archiveRoot = path.resolve(project.root, project.config.openspec.root, 'openspec/changes/archive');
  if (path.dirname(directory) !== archiveRoot || path.basename(directory) !== receipt.archive.archivedAs || await exists(changeDirectory(project, link.changeId))) throw recovery();
  await verifyMarker(project, storyId, link, directory);
  await verifyArchiveFiles(project, directory, receipt.deltaHashes, receipt.mainSpecs, receipt.tasks, checkMain);
  return receipt.tasks;
}

async function activePreflight(project: Project, link: StoryLink, openspec: OpenSpec) {
  const directory = changeDirectory(project, link.changeId);
  const status = await openspec.status(link.changeId);
  if (status.schemaName !== 'spec-driven') throw new CliError('UNSUPPORTED_SCHEMA', 'The spec-driven schema is required');
  for (const key of ['proposal', 'specs', 'design', 'tasks']) {
    const artifact = status.artifacts?.find(a => a.id === key);
    const paths = status.artifactPaths?.[key]?.existingOutputPaths;
    if (artifact?.status !== 'done' || !Array.isArray(paths) || !paths.length) throw new CliError('MISSING_ARTIFACTS', `Required artifact is not ready: ${key}`);
    for (const file of paths) {
      await assertWritablePath(directory, file);
      try {await readFile(file);} catch {throw new CliError('MISSING_ARTIFACTS', `Cannot read artifact: ${file}`, {path: file});}
    }
  }
  const tasks = await openspec.tasks(link.changeId);
  if (tasks.total < 1) throw new CliError('INCOMPLETE_TASKS', 'The task list must contain at least one task');
  if (tasks.remaining !== 0 || tasks.completed !== tasks.total || tasks.tasks.length !== tasks.total || tasks.tasks.some(t => !t.done)) throw new CliError('INCOMPLETE_TASKS', 'Complete all remaining tasks before closing', {remaining: tasks.tasks.filter(t => !t.done).map(t => t.description)});
  const validation = await openspec.validate(link.changeId);
  if (validation.valid !== true) throw new CliError('INVALID_OPENSPEC_RESPONSE', 'Could not confirm strict validation');
  const mainPaths = [];
  const specsDirectory = path.join(directory, 'specs');
  for (const file of status.artifactPaths.specs.existingOutputPaths) {
    const rel = path.relative(specsDirectory, file).split(path.sep).join('/');
    if (!specPattern.test(rel)) throw new CliError('INVALID_DELTA_PATH', `Unsupported delta path: ${rel}`);
    const main = await mainSpecPath(project, rel);
    mainPaths.push(path.relative(project.root, main));
  }
  await assertWritablePath(project.root, path.resolve(project.root, project.config.openspec.root, 'openspec/changes/archive'));
  return {tasks: {total: tasks.total, completed: tasks.completed, remaining: tasks.remaining}, mainPaths};
}

export async function closeChange(project: Project, changeId: string, openspec: OpenSpec) {
  return withProjectLock(project.root, async () => {
    await guardUpgrade(project.root);
    project = await loadProject(project.root, openspec);
    const registry = await readRegistry(project.root);
    const matches = Object.entries(registry.stories).filter(([, link]) => link.changeId === changeId);
    if (matches.length !== 1) throw new CliError('CHANGE_CONFLICT', `Cannot identify a unique link for ${changeId}`);
    const [storyId, link] = matches[0];
    const selected = await ticketForWrite(project, storyId, registry);
    if (['archiving', 'recovery-required'].includes(link.phase)) {
      if (link.phase !== 'recovery-required') {link.phase = 'recovery-required'; await writeRegistry(project.root, registry);}
      throw recovery();
    }
    const issue = workflowIssue(link, selected.record.status);
    if (issue?.code === 'INCONSISTENT_COMPLETION') throw new CliError(issue.code, issue.message);
    if (link.phase === 'closed') {
      await verifyReceipt(project, storyId, link, {checkMain: false});
      await selected.verify();
      return link;
    }
    if (link.phase !== 'active' && link.phase !== 'archived')
      throw new CliError('CHANGE_NOT_READY', 'Finish creating the change first');
    const resume = link.phase === 'archived';
    if (resume) await verifyReceipt(project, storyId, link);
    const writeCompletion = prepareTicketCompletion(project, storyId, registry, selected);
    const complete = async () => {
      await writeCompletion();
      link.phase = 'closed';
      await writeRegistry(project.root, registry);
      return link;
    };
    if (resume) return complete();
    const directory = changeDirectory(project, changeId);
    await assertWritablePath(project.root, directory);
    const deltaHashes = await treeHashes(project, directory);
    await verifyMarker(project, storyId, link, directory);
    const preflight = await activePreflight(project, link, openspec);
    if (canonicalHash(await treeHashes(project, directory)) !== canonicalHash(deltaHashes))
      throw new CliError('SOURCE_CHANGED', 'Change files were modified during verification');
    const mainBefore = await mainHashes(project, preflight.mainPaths);
    await selected.verify();
    link.pending = {deltaHashes, mainBefore};
    link.phase = 'archiving'; await writeRegistry(project.root, registry);
    let archive;
    let receipt;
    try {
      archive = await openspec.archive(changeId);
      const archiveRoot = path.resolve(project.root, project.config.openspec.root, 'openspec/changes/archive');
      if (archive?.change !== changeId || !archiveSynced(archive) || !archive.path || !archive.archivedAs || path.dirname(archive.path) !== archiveRoot || path.basename(archive.path) !== archive.archivedAs || !isWithin(archiveRoot, archive.path) || await exists(directory)) throw recovery();
      await assertWritablePath(project.root, archive.path);
      await verifyMarker(project, storyId, link, archive.path);
      const mainSpecs = await mainHashes(project, preflight.mainPaths);
      await verifyArchiveFiles(project, archive.path, deltaHashes, mainSpecs, preflight.tasks, true);
      receipt = {archive: {...archive, path: path.relative(project.root, archive.path)}, deltaHashes, mainSpecs, tasks: preflight.tasks};
    } catch (caught) {const error = asError(caught);
      let unchanged = false;
      try {unchanged = await exists(directory) && canonicalHash(await treeHashes(project, directory)) === canonicalHash(deltaHashes) && canonicalHash(await mainHashes(project, preflight.mainPaths)) === canonicalHash(mainBefore);} catch { /* Cannot prove a no-op. */ }
      await selected.verifyRegistry();
      link.phase = unchanged ? 'active' : 'recovery-required';
      await writeRegistry(project.root, registry);
      if (!unchanged) throw recovery();
      throw error;
    }
    await selected.verifyRegistry();
    link.archivePath = receipt.archive.path;
    link.receipt = receipt; link.phase = 'archived'; delete link.pending;
    await writeRegistry(project.root, registry);
    await verifyReceipt(project, storyId, link);
    return complete();
  });
}
