import {asError} from './errors.ts';
import type {Project, ProjectConfig, ProjectPaths, OpenSpec} from './types.ts';
import path from 'node:path';
import {realpath, readFile} from 'node:fs/promises';
import {CliError} from './errors.ts';
import {parseDocument} from 'yaml';
import {atomicWrite, withProjectLock, canonicalHash} from './state.ts';
import {checkSetupVersion, checkVersion, cliVersion, openSpecVersion, legacyOpenSpecVersion} from './version.ts';
import {methodManifest, object, version7} from './bmad7-install.ts';
import {bmad} from './bmad-adapter.ts';

import {assertWritablePath} from './paths.ts';
export {isWithin, assertWritablePath} from './paths.ts';

export async function readProjectConfig(root: string): Promise<ProjectConfig> {
  root = await realpath(root);
  const file = await assertWritablePath(root, '.mad-openspec/config.json');
  let value;
  try {value = JSON.parse(await readFile(file, 'utf8'));}
  catch (caught) {const error = asError(caught);throw new CliError(error.code === 'ENOENT' ? 'PROJECT_NOT_INITIALIZED' : 'INVALID_CONFIG', `Не удалось прочитать конфигурацию: ${file}`, {path: file});}
  const source = value?.bmad;
  const tickets = source?.version === version7 && value.schemaVersion === 3 && source.manifest === methodManifest && !('epics' in source || 'sprintStatus' in source);
  const documents = source?.version === bmad.version && [1, 2].includes(value?.schemaVersion) && !('initiative' in source);
  const migration = value?.migration;
  if (migration !== undefined && (!tickets || !object(migration) || migration.initiative !== source.initiative ||
      !object(migration.links) || Object.entries(migration.links).some(([id,hash]) =>
        !/^[1-9]\d*\.[1-9]\d*$/.test(id) || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash))))
    throw new CliError('INVALID_CONFIG', 'Повреждены сведения о перенесённых связях', {path:file});
  const strings = [source?.manifest, value?.openspec?.root, ...(tickets ? [source.initiative] : [source?.epics, source?.sprintStatus])];
  if ((!documents && !tickets) || (value?.madOpenSpecVersion !== undefined && (typeof value.madOpenSpecVersion !== 'string' || !value.madOpenSpecVersion.trim())) || strings.some(x => typeof x !== 'string' || !x) || ![openSpecVersion, legacyOpenSpecVersion].includes(value.openspec.version) || value.openspec.schema !== 'spec-driven') {
    throw new CliError('INVALID_CONFIG', 'Неверная конфигурация MadOpenSpec', {path: file});
  }
  for (const rel of strings) {
    if (path.isAbsolute(rel)) throw new CliError('INVALID_CONFIG', 'Пути конфигурации должны быть относительными', {path: rel});
    await assertWritablePath(root, rel);
  }
  return value;
}

export async function loadConfig(root: string): Promise<ProjectConfig> {
  root = await realpath(root);
  const value = await readProjectConfig(root);
  checkVersion(value.madOpenSpecVersion ?? null);
  if (value.openspec.version !== openSpecVersion) throw new CliError('VERSION_MISMATCH', 'Выполните mad-openspec update для обновления OpenSpec.');
  await checkSetupVersion(root);
  value.openspec.root = path.relative(root, await realpath(path.resolve(root, value.openspec.root))) || '.';
  return value;
}

async function checkProject(project: Project, openspec: OpenSpec) {
  const {root, config} = project;
  if (config.bmad.initiative) {
    await checkOpenSpec(project, openspec);
    return project;
  }
  const {manifest, backlog, status} = bmad.sources(project);
  for (const file of [manifest, backlog, status]) await assertWritablePath(root, file);
  bmad.validateManifest(await readFile(path.resolve(root, manifest), 'utf8'));
  await checkOpenSpec(project, openspec);
  await bmad.readBacklog(path.resolve(root, backlog));
  await bmad.readStatuses(path.resolve(root, status));
  return project;
}

export async function checkOpenSpec({root, config}: Project, openspec: OpenSpec) {
  if (await openspec.version() !== openSpecVersion) throw new CliError('UNSUPPORTED_VERSION', `Требуется OpenSpec ${openSpecVersion}`);
  const expected = await realpath(path.resolve(root, config.openspec.root));
  const context = await openspec.context();
  if (context?.root?.source !== 'nearest' || !context.root.path || await realpath(context.root.path) !== expected) throw new CliError('UNSUPPORTED_OPENSPEC_ROOT', 'Внешние stores и перенаправленные OpenSpec roots не поддерживаются');
  await assertWritablePath(root, path.resolve(root, config.openspec.root, 'openspec'));
  const doc = parseDocument(await readFile(path.join(expected, 'openspec/config.yaml'), 'utf8'));
  if (doc.errors.length || doc.has('store') || (doc.get('schema') ?? 'spec-driven') !== 'spec-driven') throw new CliError('UNSUPPORTED_SCHEMA', 'Требуется локальная spec-driven schema без store');
  await openspec.schema();
}

export async function initProject(root: string, options: ProjectPaths, openspec: OpenSpec) {
  root = path.resolve(root);
  const relative = async (key: keyof ProjectPaths) => {
    if (typeof options[key] !== 'string' || !options[key]) throw new CliError('INVALID_CONFIG', `Не задан путь ${key}`);
    const file = await assertWritablePath(root, options[key]);
    if (key === 'openspecRoot') return path.relative(await realpath(root), await realpath(file)) || '.';
    return path.relative(root, file) || '.';
  };
  const config = {schemaVersion: 2, madOpenSpecVersion: cliVersion, bmad: {version: bmad.version, manifest: await relative('manifest'), epics: await relative('epics'), sprintStatus: await relative('sprintStatus')}, openspec: {version: openSpecVersion, root: await relative('openspecRoot'), schema: 'spec-driven'}};
  root = await realpath(root);
  return withProjectLock(root, async () => {
    await checkSetupVersion(root);
    await checkProject({root, config}, openspec);
    try {
      const existing = await loadConfig(root);
      if (canonicalHash(existing) !== canonicalHash(config)) throw new CliError('CONFIG_ALREADY_EXISTS', 'Конфигурация уже существует с другими значениями');
    } catch (caught) {const error = asError(caught);
      if (error.code !== 'PROJECT_NOT_INITIALIZED') throw error;
      await atomicWrite(root, '.mad-openspec/config.json', `${JSON.stringify(config, null, 2)}\n`);
    }
    return {root, config};
  });
}

export async function loadProject(root: string, openspec: OpenSpec) {
  root = await realpath(root);
  return checkProject({root, config: await loadConfig(root)}, openspec);
}
