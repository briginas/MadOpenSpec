import {asError} from './errors.ts';
import type {Registry, StoryLink} from './types.ts';
import {createHash, randomUUID} from 'node:crypto';
import {readFile, writeFile, mkdir, rename, rm, open} from 'node:fs/promises';
import path from 'node:path';
import {assertWritablePath} from './paths.ts';
import {CliError} from './errors.ts';

export function canonicalHash(value: unknown) {
  const canonical = (x: unknown): unknown => Array.isArray(x) ? x.map(canonical) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical((x as Record<string, unknown>)[k])])) : x;
  return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}

export async function atomicWrite(root: string, target: string, contents: string) {
  const file = await assertWritablePath(root, target);
  await mkdir(path.dirname(file), {recursive: true});
  await assertWritablePath(root, file);
  const temporary = `${file}.tmp-${randomUUID()}`;
  try {
    await writeFile(temporary, contents, {flag: 'wx'});
    await assertWritablePath(root, file);
    await rename(temporary, file);
  } finally {await rm(temporary, {force: true});}
}

// The connection pins the original ownership independently of mutable phase and receipt.
export function ownershipHash(link:StoryLink) {
  const {source,statusKey,storyFile,changeId,inputHash,original} = link;
  return canonicalHash({source,statusKey,storyFile,changeId,inputHash,original});
}

export function validRegistry(value: unknown): value is Registry {
  const object = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === 'object' && !Array.isArray(x);
  return object(value) && value.schemaVersion === 1 && object(value.stories) && Object.entries(value.stories).every(([id, link]) => {
    if (object(link) && link.original !== undefined) {
      const o = link.original;
      const prefix = id.replace('.', '-');
      if (!object(o) || typeof o.source !== 'string' || !o.source || typeof o.statusKey !== 'string' ||
          !(o.statusKey === prefix || o.statusKey.startsWith(prefix+'-')) ||
          !(o.storyFile === null || typeof o.storyFile === 'string') ||
          !object(o.hashes) || !Object.hasOwn(o.hashes,o.source) || (o.storyFile && !Object.hasOwn(o.hashes,o.storyFile)) ||
          Object.values(o.hashes).some(h=>typeof h !== 'string' || !/^[a-f0-9]{64}$/.test(h))) return false;
    }
    return /^[1-9]\d*\.[1-9]\d*$/.test(id) && object(link) && ['source', 'statusKey', 'changeId', 'inputHash'].every(k => typeof link[k] === 'string' && link[k]) &&
      link.changeId === `story-${id.replace('.', '-')}` && typeof link.inputHash === 'string' && /^[a-f\d]{64}$/.test(link.inputHash) &&
      (link.storyFile === null || typeof link.storyFile === 'string') && (link.archivePath === null || typeof link.archivePath === 'string') &&
      typeof link.phase === 'string' && ['creating', 'active', 'archiving', 'archived', 'closed', 'recovery-required'].includes(link.phase) &&
      (link.receipt === null || object(link.receipt));
  });
}

export async function readRegistry(root: string): Promise<Registry> {
  const file = await assertWritablePath(root, '.mad-openspec/registry.json');
  let value;
  try {value = JSON.parse(await readFile(file, 'utf8'));}
  catch (caught) {const error = asError(caught);
    if (error.code === 'ENOENT') return {schemaVersion: 1, stories: {}};
    throw new CliError('INVALID_REGISTRY', 'Не удалось прочитать реестр; исходный файл сохранён', {path: file});
  }
  if (!validRegistry(value)) throw new CliError('INVALID_REGISTRY', 'Повреждена структура реестра', {path: file});
  return value;
}

export function parseRegistry(raw: string | null): Registry {
  if (raw === null) return {schemaVersion: 1, stories: {}};
  let value: unknown;
  try {value = JSON.parse(raw);} catch {throw new CliError('INVALID_REGISTRY', 'Не удалось прочитать реестр; исходный файл сохранён');}
  if (!validRegistry(value)) throw new CliError('INVALID_REGISTRY', 'Повреждена структура реестра');
  return value;
}

export async function writeRegistry(root: string, registry: unknown) {
  const content = `${JSON.stringify(registry, null, 2)}\n`;
  if (!validRegistry(registry)) throw new CliError('INVALID_REGISTRY', 'Неверная структура реестра');
  await atomicWrite(root, '.mad-openspec/registry.json', content);
}

export const journalFile = '.mad-openspec/migration/pending.json';
export const migrationPending = () => new CliError('MIGRATION_PENDING',
  'Миграция BMAD не завершена. Проверьте mad-openspec migrate --finish --initiative <path> --dry-run или восстановите BMAD 6 перед migrate --abort.', {path:journalFile});

export async function guardMigration(root: string) {
  const file = await assertWritablePath(root,journalFile);
  try {await readFile(file);}
  catch (error) {if (asError(error).code === 'ENOENT') return; throw error;}
  throw migrationPending();
}

export async function withProjectLock<T>(root: string, action: () => Promise<T>, {migration = false} = {}): Promise<T> {
  const file = await assertWritablePath(root, '.mad-openspec/write.lock');
  await mkdir(path.dirname(file), {recursive: true});
  let handle;
  try {handle = await open(file, 'wx');}
  catch (caught) {const error = asError(caught);
    if (error.code === 'EEXIST') throw new CliError('PROJECT_LOCKED', 'Проект занят. Проверьте PID в write.lock; удаляйте lock вручную только после подтверждения, что процесс завершён.', {path: file});
    throw error;
  }
  try {
    await handle.writeFile(JSON.stringify({pid: process.pid, startedAt: new Date().toISOString()}));
    if (!migration) await guardMigration(root);
    return await action();
  } finally {await handle.close(); await rm(file, {force: true});}
}
