import {asError} from './errors.ts';
import type {Project, ProjectConfig, OpenSpec} from './types.ts';
import path from 'node:path';
import {realpath, readFile} from 'node:fs/promises';
import {CliError} from './errors.ts';
import {parseDocument} from 'yaml';
import {checkSetupVersion, checkVersion, openSpecVersion, legacyOpenSpecVersion} from './version.ts';
import {methodManifest, object, selectInitiative, version7} from './bmad7-install.ts';

import {assertWritablePath} from './paths.ts';
export {isWithin, assertWritablePath} from './paths.ts';

export async function readProjectConfig(root: string): Promise<ProjectConfig> {
  root = await realpath(root);
  const file = await assertWritablePath(root, '.mad-openspec/config.json');
  let value;
  try {value = JSON.parse(await readFile(file, 'utf8'));}
  catch (caught) {const error = asError(caught);throw new CliError(error.code === 'ENOENT' ? 'PROJECT_NOT_INITIALIZED' : 'INVALID_CONFIG', `Could not read configuration: ${file}`, {path: file});}
  const source = value?.bmad;
  const tickets = source?.version === version7 && value.schemaVersion === 3 && source.manifest === methodManifest && !('epics' in source || 'sprintStatus' in source);
  const migration = value?.migration;
  if (migration !== undefined && (!tickets || !object(migration) || migration.initiative !== source.initiative ||
      !object(migration.links) || Object.entries(migration.links).some(([id,hash]) =>
        !/^[1-9]\d*\.[1-9]\d*$/.test(id) || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash))))
    throw new CliError('INVALID_CONFIG', 'Corrupt migration link records', {path:file});
  const strings = [source?.manifest, value?.openspec?.root, source?.initiative];
  if (!tickets || (value?.madOpenSpecVersion !== undefined && (typeof value.madOpenSpecVersion !== 'string' || !value.madOpenSpecVersion.trim())) || strings.some(x => typeof x !== 'string' || !x.trim()) || ![openSpecVersion, legacyOpenSpecVersion].includes(value.openspec.version) || value.openspec.schema !== 'spec-driven') {
    throw new CliError('INVALID_CONFIG', 'Invalid MadOpenSpec configuration', {path: file});
  }
  for (const rel of strings) {
    if (path.isAbsolute(rel)) throw new CliError('INVALID_CONFIG', 'Configuration paths must be relative', {path: rel});
    await assertWritablePath(root, rel);
  }
  return value;
}

export async function loadConfig(root: string): Promise<ProjectConfig> {
  root = await realpath(root);
  const value = await readProjectConfig(root);
  checkVersion(value.madOpenSpecVersion ?? null);
  if (value.openspec.version !== openSpecVersion) throw new CliError('VERSION_MISMATCH', 'Run mad-openspec update to upgrade OpenSpec.');
  await checkSetupVersion(root);
  value.openspec.root = path.relative(root, await realpath(path.resolve(root, value.openspec.root))) || '.';
  return value;
}

export async function checkOpenSpec({root, config}: Project, openspec: OpenSpec) {
  if (await openspec.version() !== openSpecVersion) throw new CliError('UNSUPPORTED_VERSION', `OpenSpec ${openSpecVersion} is required`);
  const expected = await realpath(path.resolve(root, config.openspec.root));
  const context = await openspec.context();
  if (context?.root?.source !== 'nearest' || !context.root.path || await realpath(context.root.path) !== expected) throw new CliError('UNSUPPORTED_OPENSPEC_ROOT', 'External stores and redirected OpenSpec roots are unsupported');
  await assertWritablePath(root, path.resolve(root, config.openspec.root, 'openspec'));
  const file = await assertWritablePath(expected, 'openspec/config.yaml');
  const doc = parseDocument(await readFile(file, 'utf8'));
  if (doc.errors.length || doc.has('store') || (doc.get('schema') ?? 'spec-driven') !== 'spec-driven') throw new CliError('UNSUPPORTED_SCHEMA', 'A local spec-driven schema without a store is required');
  await openspec.schema();
}

export async function loadProject(root: string, openspec: OpenSpec) {
  root = await realpath(root);
  const config = await loadConfig(root);
  const selected = await selectInitiative(root, config.bmad.initiative);
  if (selected.initiative !== config.bmad.initiative)
    throw new CliError('INVALID_CONFIG', 'The connected initiative path changed');
  const project = {root, config};
  await checkOpenSpec(project, openspec);
  return project;
}
