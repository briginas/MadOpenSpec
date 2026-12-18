import {createHash} from 'node:crypto';
import {readdir, realpath, stat} from 'node:fs/promises';
import path from 'node:path';
import {assertWritablePath, isWithin} from './paths.ts';
import {installationFiles, ticketScript} from './bmad7-install.ts';
import {snapshotReader} from './snapshot.ts';
import {asError, CliError} from './errors.ts';

// A new file can turn an unplanned entry into a completed one without changing any index.
export async function ticketSnapshot(root: string, initiative: string, {trackRegistry = true, trackConnection = true} = {}) {
  const reader = snapshotReader({root});
  const base = await assertWritablePath(root, initiative);
  if (await realpath(base) !== base || !/^initiative-.+/.test(path.basename(base)))
    throw new CliError('INVALID_CONFIG', 'Нужен канонический каталог инициативы', {path: initiative});
  const files = new Map<string, Buffer>();
  const runtime: Record<string,string|null> = {};
  const dirs = new Map<string, string>();
  const physical = new Map<string, string>();
  for (const file of [...installationFiles, ...(trackConnection ? ['.mad-openspec/config.json'] : []), ...(trackRegistry ? ['.mad-openspec/registry.json'] : []), '_bmad/scripts/frontmatter.py']) {
    const bytes = await reader.read(file, true);
    runtime[file] = bytes && createHash('sha256').update(bytes).digest('hex');
    if (file === ticketScript && !bytes?.length) throw new CliError('MISSING_BMAD', 'Не найден tickets.py', {path: file});
  }
  // When the module ships its script alongside the manifest, a stale runtime must not pass the pin check.
  const shipped = await reader.read('.agents/skills/bmod-method/scripts/tickets.py', true);
  if (shipped && !shipped.equals((await reader.read(ticketScript))!))
    throw new CliError('UNSUPPORTED_VERSION', 'Установленный tickets.py отличается от модуля Method', {path: ticketScript});
  const names = async (dir: string) => {
    try {return (await readdir(await assertWritablePath(root, dir))).sort();}
    catch (error) {if (asError(error).code === 'ENOENT') return []; throw error;}
  };
  const walk = async (dir: string, depth: number) => {
    const entries = await names(dir);
    dirs.set(dir, JSON.stringify(entries));
    for (const name of entries) {
      const file = path.join(dir, name);
      const destination = await realpath(await assertWritablePath(root, file));
      if (!isWithin(base, destination)) throw new CliError('UNSAFE_PATH', 'Источник вне инициативы', {path: file});
      physical.set(file, destination);
      const info = await stat(destination);
      if (info.isDirectory() && ((depth === 1 && name.startsWith('epic-')) || ((depth === 0 || depth === 2) && name === 'tickets'))) {
        if (destination !== path.resolve(root, file)) throw new CliError('UNSAFE_PATH', 'Неоднозначный каталог тикетов', {path: file});
        await walk(file, depth + 1);
      } else if (info.isFile() && (name === 'tickets.toml' || name.endsWith('.md'))) {
        files.set(file, (await reader.read(file))!);
      }
    }
  };
  await walk(initiative, 0);
  const hashes = Object.fromEntries([...files].map(([file, bytes]) => [file, createHash('sha256').update(bytes).digest('hex')]));
  const verify = async () => {
    const issues = await reader.verify();
    for (const [file, before] of dirs) {
      try {
        const after = JSON.stringify(await names(file));
        if (after === before) continue;
      } catch { /* Treat a disappearing or escaping path as a concurrent edit. */ }
      issues.push({code: 'SOURCE_CHANGED', message: 'Источник BMAD изменился во время проверки', path: file});
    }
    for (const [file, destination] of physical) {
      if (await realpath(path.resolve(root, file)).catch(() => null) !== destination)
        issues.push({code: 'SOURCE_CHANGED', message: 'Изменился путь источника', path: file});
    }
    return issues;
  };
  return {...reader, files, hashes, runtime, verify};
}
export type TicketSnapshot = Awaited<ReturnType<typeof ticketSnapshot>>;
