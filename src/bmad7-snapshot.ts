import {createHash} from 'node:crypto';
import {readdir, realpath, stat} from 'node:fs/promises';
import path from 'node:path';
import {assertWritablePath, isWithin} from './paths.ts';
import {installationFiles, ticketScript} from './bmad7-install.ts';
import {snapshotReader} from './snapshot.ts';
import {journalFile, migrationPending} from './state.ts';
import {asError, CliError} from './errors.ts';

// A new file can turn an unplanned entry into a completed one without changing any index.
export async function ticketSnapshot(root: string, initiative: string, {trackRegistry = true} = {}) {
  const reader = snapshotReader({root});
  if (await reader.read(journalFile, true)) throw migrationPending();
  const base = await assertWritablePath(root, initiative);
  if (await realpath(base) !== base || !/^initiative-.+/.test(path.basename(base)))
    throw new CliError('INVALID_CONFIG', 'A canonical initiative directory is required', {path: initiative});
  const files = new Map<string, Buffer>();
  const dirs = new Map<string, string>();
  const physical = new Map<string, string>();
  for (const file of [...installationFiles, '.mad-openspec/config.json', ...(trackRegistry ? ['.mad-openspec/registry.json'] : []), '_bmad/scripts/frontmatter.py']) {
    const bytes = await reader.read(file, true);
    if (file === ticketScript && !bytes?.length) throw new CliError('MISSING_BMAD', 'Cannot find tickets.py', {path: file});
  }
  // When the module ships its script alongside the manifest, a stale runtime must not pass the pin check.
  const shipped = await reader.read('.agents/skills/bmod-method/scripts/tickets.py', true);
  if (shipped && !shipped.equals((await reader.read(ticketScript))!))
    throw new CliError('UNSUPPORTED_VERSION', 'The installed tickets.py differs from the Method module', {path: ticketScript});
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
      if (!isWithin(base, destination)) throw new CliError('UNSAFE_PATH', 'Source outside the initiative', {path: file});
      physical.set(file, destination);
      const info = await stat(destination);
      if (info.isDirectory() && ((depth === 1 && name.startsWith('epic-')) || ((depth === 0 || depth === 2) && name === 'tickets'))) {
        if (destination !== path.resolve(root, file)) throw new CliError('UNSAFE_PATH', 'Ambiguous ticket directory', {path: file});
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
      issues.push({code: 'SOURCE_CHANGED', message: 'The BMAD source changed during verification', path: file});
    }
    for (const [file, destination] of physical) {
      if (await realpath(path.resolve(root, file)).catch(() => null) !== destination)
        issues.push({code: 'SOURCE_CHANGED', message: 'The source path changed', path: file});
    }
    return issues;
  };
  return {...reader, files, hashes, verify, hasModuleScript: Boolean(shipped)};
}
export type TicketSnapshot = Awaited<ReturnType<typeof ticketSnapshot>>;
