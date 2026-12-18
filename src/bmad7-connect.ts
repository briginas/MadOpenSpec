import {ticketSnapshot} from './bmad7-snapshot.ts';
import path from 'node:path';
import {realpath} from 'node:fs/promises';
import {methodManifest, selectInitiative, version7} from './bmad7-install.ts';
import {bmad7} from './bmad-adapter.ts';
import {checkTicketLink} from './create.ts';
import {assertWritablePath, checkOpenSpec, loadConfig} from './project.ts';
import {makeOpenSpec} from './openspec.ts';
import {checkSetupVersion, cliVersion, openSpecVersion} from './version.ts';
import {asError, CliError} from './errors.ts';
import {atomicWrite, canonicalHash, parseRegistry, withProjectLock} from './state.ts';
import type {OpenSpec, ProjectConfig, ProjectPaths} from './types.ts';

export async function connectTickets(root: string, options: Partial<ProjectPaths> & {initiative?: string}, saved?: ProjectConfig, openspec?: OpenSpec) {
  if (options.manifest !== undefined || options.epics !== undefined || options.sprintStatus !== undefined || options.openspecRoot?.trim() === '')
    throw new CliError('INVALID_ARGUMENTS', 'Для BMAD 7 используйте --initiative <path> и при необходимости --openspec-root');
  const selection = await selectInitiative(root, options.initiative ?? saved?.bmad.initiative);
  const {initiative} = selection;
  const openRoot = await realpath(await assertWritablePath(root, options.openspecRoot ?? saved?.openspec.root ?? '.'));
  const config: ProjectConfig = {
    ...saved, schemaVersion: 3, madOpenSpecVersion: cliVersion,
    bmad: {version: version7, manifest: methodManifest, initiative},
    openspec: {version: openSpecVersion, root: path.relative(root, openRoot) || '.', schema: 'spec-driven'}
  };
  const project = {root, config};
  return withProjectLock(root, async () => {
    await checkSetupVersion(root);
    let current;
    try {current = await loadConfig(root);} catch (err) {if (asError(err).code !== 'PROJECT_NOT_INITIALIZED') throw err;}
    if (canonicalHash(current ?? null) !== canonicalHash(saved ?? null) || (current && canonicalHash(current) !== canonicalHash(config)))
      throw new CliError('CONFIG_ALREADY_EXISTS', 'Нельзя заменить подключённый источник');
    const snapshot = await ticketSnapshot(root, initiative);
    const registry = parseRegistry((await snapshot.read('.mad-openspec/registry.json', true))?.toString() ?? null);
    for (const id of Object.keys(config.migration?.links ?? {})) {
      if (!registry.stories[id]) throw new CliError('CHANGE_CONFLICT','Отсутствует перенесённая связь '+id,{storyId:id});
    }
    await checkOpenSpec(project, openspec ?? makeOpenSpec({cwd: openRoot}));
    const tree = await bmad7.read(root, initiative, snapshot);
    const inconsistent = tree.declarations.find(d=>!tree.stories.get(d.storyId)?.ticket);
    if (inconsistent) throw new CliError('INVALID_TICKET_SOURCE', inconsistent.issues[0].message, {storyId:inconsistent.storyId});
    for (const [id, link] of Object.entries(registry.stories)) await checkTicketLink(project, tree, id, link);
    if ((await selectInitiative(root, options.initiative ?? current?.bmad.initiative)).initiative !== initiative || (await snapshot.verify()).length)
      throw new CliError('SOURCE_CHANGED', 'Источник BMAD изменился во время подключения');
    if (!current) await atomicWrite(root, '.mad-openspec/config.json', JSON.stringify(config, null, 2) + '\n');
    const sources: Record<string, {path: string; origin: string}> = {
      manifest: {path: methodManifest, origin: 'method'},
      initiative: {path: initiative, origin: current ? 'saved' : selection.origin},
      openspecRoot: {path: config.openspec.root, origin: options.openspecRoot ? 'explicit' : current ? 'saved' : 'default'}
    };
    return {...project, sources};
  });
}
