import {guardUpgrade} from './upgrade-guard.ts';
import {checkTicketIdentity, ticketForWrite} from './bmad7-write.ts';
import {ticketKind, type TicketTree} from './bmad7.ts';
import {asError} from './errors.ts';
import type {Project, StoryLink, OpenSpec} from './types.ts';
import path from 'node:path';
import {readFile, writeFile, mkdir, lstat} from 'node:fs/promises';
import {CliError} from './errors.ts';
import {assertWritablePath, loadProject} from './project.ts';
import {readRegistry, writeRegistry, canonicalHash, ownershipHash, withProjectLock} from './state.ts';
import {validateInput} from './input.ts';
import {snapshotReader} from './snapshot.ts';
import {unlinkedChanges} from './workflow-links.ts';
import {renderChange} from './render.ts';

export const changeDirectory = (project: Project, id: string) => path.resolve(project.root, project.config.openspec.root, 'openspec/changes', id);
export async function exists(file: string) {
  try {await lstat(file); return true;} catch (caught) {const error = asError(caught);if (error.code === 'ENOENT') return false; throw error;}
}
export async function verifyMarker(project: Project, storyId: string, link: StoryLink, directory: string) {
  const file = await assertWritablePath(project.root, path.join(directory, '.mad-openspec-link.json'));
  await assertWritablePath(directory, file);
  let marker;
  try {marker = JSON.parse(await readFile(file, 'utf8'));} catch {throw new CliError('CHANGE_CONFLICT', 'Could not verify the link marker', {path: file});}
  const anchor = project.config.migration?.links[storyId];
  if (link.original || anchor) {
    if (!link.original || !project.config.bmad.initiative || project.config.migration?.initiative !== project.config.bmad.initiative ||
        anchor !== ownershipHash(link)) throw new CliError('CHANGE_CONFLICT','Could not verify the original source for '+storyId);
  }
  if (marker.schemaVersion !== 1 || marker.storyId !== storyId || marker.inputHash !== link.inputHash || marker.changeId !== link.changeId || marker.source !== (link.original?.source ?? link.source)) throw new CliError('CHANGE_CONFLICT', 'The marker does not match the registry', {path: file});
  return marker;
}

export async function checkTicketLink(project: Project, tree: TicketTree, id: string, link: StoryLink) {
  checkTicketIdentity(tree, id, link);
  const dir = link.archivePath ?? changeDirectory(project, link.changeId);
  await verifyMarker(project, id, link, await assertWritablePath(project.root, dir));
}

async function artifactExists(file: string) {
  try {
    if ((await lstat(file)).isFile()) return true;
    throw new CliError('CHANGE_CONFLICT', 'Expected a regular change file', {path: file});
  } catch (error) {
    if (asError(error).code === 'ENOENT') return false;
    throw error;
  }
}

export async function createChange(project: Project, {storyId, input}: {storyId: string; input: unknown}, openspec: OpenSpec) {
  return withProjectLock(project.root, async () => {
    await guardUpgrade(project.root);
    project = await loadProject(project.root, openspec);
    if (!/^[1-9]\d*\.[1-9]\d*$/.test(storyId)) throw new CliError('INVALID_INPUT', 'Invalid story ID');
    const registry = await readRegistry(project.root);
    const selected = await ticketForWrite(project, storyId, registry);
    const source = selected.ticket.index;
    const inputHash = canonicalHash(input);
    const previous = registry.stories[storyId];
    if (!previous && project.config.migration?.links[storyId])
      throw new CliError('CHANGE_CONFLICT','Missing migrated link for '+storyId);
    if (previous) {
      if (['archiving','recovery-required'].includes(previous.phase))
        throw new CliError('RECOVERY_REQUIRED', 'Check the archive result for ' + previous.changeId);
      const directory = previous.archivePath ? path.resolve(project.root, previous.archivePath) : changeDirectory(project, previous.changeId);
      if (previous.phase !== 'creating') {
        await assertWritablePath(project.root, directory);
        await verifyMarker(project, storyId, previous, directory);
        await selected.verify();
        if (inputHash !== previous.inputHash) throw new CliError('STORY_ALREADY_LINKED', `Story already linked to ${previous.changeId}. Refine the existing change`);
        return previous;
      }
      if (previous.original || project.config.migration?.links[storyId])
        throw new CliError('CHANGE_CONFLICT', 'Cannot recreate a migrated link');
      if (inputHash !== previous.inputHash) throw new CliError('STORY_ALREADY_LINKED', `Story already linked to ${previous.changeId}. Refine the existing change`);
    }
    const orphan = (await unlinkedChanges(project, registry)).find(issue => issue.storyId === storyId);
    if (orphan) throw new CliError('CHANGE_CONFLICT', orphan.message, {path: orphan.path});
    const reader = snapshotReader(project);
    const prepared = await validateInput(project, storyId, input, selected.ticket, reader);
    const verifySources = async () => {
      await selected.verify();
      const [issue] = await reader.verify();
      if (issue) throw new CliError(issue.code, issue.message, issue);
    };
    const {key: statusKey, status: currentStatus} = selected.record;
    if (currentStatus === 'dropped') throw new CliError('CHANGE_CONFLICT', 'The ticket was dropped');
    if (ticketKind(currentStatus) === 'done') throw new CliError('STORY_COMPLETED', 'Cannot reopen a completed story');
    const changeId = `story-${storyId.replace('.', '-')}`;
    const directory = changeDirectory(project, changeId);
    await assertWritablePath(project.root, directory);
    const present = await exists(directory);
    if (present && !previous) throw new CliError('CHANGE_CONFLICT', `The name ${changeId} is already in use`);
    const link: StoryLink = previous ?? {source, statusKey, storyFile: selected.ticket.leaf, changeId, inputHash, phase: 'creating', archivePath: null, receipt: null};
    if (link.statusKey !== statusKey) throw new CliError('CHANGE_CONFLICT', 'The BMAD key changed after the link was created');
    if (present) await verifyMarker(project, storyId, link, directory);
    const files = renderChange(prepared);
    // Validate every destination even when an existing file will be preserved.
    if (present) for (const relative of [...files.keys(), '.openspec.yaml']) {
      await artifactExists(await assertWritablePath(directory, relative));
    }
    await verifySources();
    if (!previous) {registry.stories[storyId] = link; await writeRegistry(project.root, registry);}
    if (!present) {
      await openspec.create(changeId);
      await assertWritablePath(project.root, directory);
      await writeFile(await assertWritablePath(directory, '.mad-openspec-link.json'), `${JSON.stringify({schemaVersion: 1, storyId, source: link.source, changeId, inputHash}, null, 2)}\n`, {flag: 'wx'});
    }
    const status = await openspec.status(changeId);
    if (status.schemaName !== 'spec-driven') throw new CliError('UNSUPPORTED_SCHEMA', 'The spec-driven schema is required');
    await verifySources();
    for (const [relative, content] of files) {
      const file = await assertWritablePath(directory, relative);
      if (await artifactExists(file)) continue;
      await mkdir(path.dirname(file), {recursive: true});
      await assertWritablePath(directory, file);
      await writeFile(file, content, {flag: 'wx'});
    }
    await verifySources();
    link.phase = 'active'; await writeRegistry(project.root, registry);
    return link;
  });
}
