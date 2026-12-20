import {readFile, realpath, readdir} from 'node:fs/promises';
import path from 'node:path';
import {parse} from 'smol-toml';
import {asError, CliError} from './errors.ts';
import {execute} from './process.ts';
import {assertWritablePath} from './paths.ts';
import type {ProcessRunner} from './types.ts';

export const methodManifest = '.agents/skills/bmod-method/bmod.toml';
export const ticketScript = '_bmad/method/scripts/tickets.py';
export const version7 = '7.2.1';
const storeConfig = '_bmad/custom/ticketing-store-config.toml';
const configLayers = ['_bmad/config.toml', '_bmad/custom/config.toml', '_bmad/custom/config.user.toml'];
export const installationFiles = [methodManifest, ticketScript, '_bmad/method/scripts/frontmatter.py', storeConfig, ...configLayers];

export async function hasMethod(root: string) {
  try {
    await readFile(await assertWritablePath(root, methodManifest));
    return true;
  } catch (error) {
    if (asError(error).code === 'ENOENT') return false;
    throw error;
  }
}

export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function table(root: string, file: string, name: string, optional = false) {
  try {
    const data = parse((await readFile(await assertWritablePath(root, file), 'utf8')).replace(/^\uFEFF/, ''));
    const group = data[name];
    if (group === undefined) return {};
    if (object(group)) return group;
    throw new Error('Expected a table for ' + name);
  } catch (error) {
    if (error instanceof CliError) throw error;
    if (optional && asError(error).code === 'ENOENT') return {};
    throw new CliError('BMAD_CONFIG_ERROR', `BMAD: ${file}: ${asError(error).message}`, {path: file});
  }
}

export async function installation(root: string) {
  const method = await table(root, methodManifest, 'bmod');
  if (method.code !== 'method' || method.version !== version7)
    throw new CliError('UNSUPPORTED_VERSION', `BMAD Method ${version7} required, found ${method.version ?? '?'}`, {path: methodManifest});
  const {store} = await table(root, storeConfig, 'tickets', true);
  if (store !== undefined && store !== 'repo')
    throw new CliError('UNSUPPORTED_STORE', `Expected a local repo store, found ${store}`, {path: storeConfig});
  const core: Record<string, unknown> = {};
  for (const file of configLayers) Object.assign(core, await table(root, file, 'core', file !== configLayers[0]));
  const output = core.output_folder ?? '_bmad-output';
  const active = core.active_initiative ?? '';
  if (typeof output !== 'string' || !output.trim() || typeof active !== 'string' || /[{}]/.test(output.replaceAll('{project-root}', root)))
    throw new CliError('BMAD_CONFIG_ERROR', 'Check core.output_folder and core.active_initiative');
  return {output: await assertWritablePath(root, output.replaceAll('{project-root}', root)), active: active.trim()};
}

export async function queryTickets(root: string, initiative: string, ref?: string, run: ProcessRunner = execute) {
  const script = await assertWritablePath(root, ticketScript);
  const dir = await assertWritablePath(root, initiative);
  const args = ['-I', '-B', script, '--project-root', root, '--no-workspace', ...(ref ? ['find', dir, ref] : ['status', dir])];
  let result;
  try {
    result = await run('python3', args, {cwd: root, timeout: 30000});
  } catch (error) {
    throw new CliError('MISSING_PREREQUISITE', `BMAD 7 requires Python 3.11+ with PyYAML: ${asError(error).message}`);
  }
  if (result.code !== 0) {
    const message = (result.stderr || result.stdout).trim();
    const code = /ModuleNotFoundError|ImportError|SyntaxError/.test(message) ? 'MISSING_PREREQUISITE'
      : /cycle through|names no |matches no |two (entries|epics)|: after /.test(message) ? 'INVALID_BACKLOG' : 'TICKET_READER_ERROR';
    const hint = code === 'MISSING_PREREQUISITE' ? 'Check that Python 3.11+ and PyYAML are installed. ' : '';
    throw new CliError(code, `${hint}tickets.py: ${message || 'No result'}`, {path: initiative});
  }
  let data;
  try {data = JSON.parse(result.stdout);} catch { /* Report malformed output below. */ }
  if (!object(data) || (ref ? data.ref !== ref : data.folder !== path.basename(dir) || !Array.isArray(data.tickets) || !Array.isArray(data.epics)))
    throw new CliError('INVALID_TICKET_RESPONSE', 'Invalid response from tickets.py', {path: initiative, ref});
  if (!ref && data.store !== 'repo') throw new CliError('UNSUPPORTED_STORE', `Could not verify the local repo store: ${data.store}`);
  return data;
}

export async function selectInitiative(root: string, explicit?: string) {
  const {output, active} = await installation(root);
  let selected = explicit;
  if (explicit !== undefined && (!explicit.trim() || path.isAbsolute(explicit)))
    throw new CliError('INVALID_ARGUMENTS', '--initiative requires a path relative to the project root');
  if (!selected) {
    const candidates = new Set<string>();
    const scan = async (parent: string) => {
      let entries;
      try {entries = await readdir(await assertWritablePath(root, parent), {withFileTypes: true});}
      catch (error) {if (asError(error).code === 'ENOENT') return; throw error;}
      for (const entry of entries) {
        if (!/^(initiative|program)-.+/.test(entry.name) || entry.isFile()) continue;
        const dir = await realpath(await assertWritablePath(root, path.join(parent, entry.name)));
        if (entry.name.startsWith('program-')) {
          if (parent === output) await scan(path.join(dir, 'tickets'));
        } else candidates.add(path.relative(root, dir));
      }
    };
    await scan(output);
    const paths = [...candidates].sort();
    if (!paths.length && !active) throw new CliError('BACKLOG_NOT_FOUND', 'No BMAD 7 initiative found', {path: output});
    if (paths.length > 1) throw new CliError('BACKLOG_AMBIGUOUS', `Select an initiative with --initiative <path>: ${paths.join(', ')}`, {candidates: paths});
    selected = active ? path.resolve(output, active) : paths[0];
  }
  const folder = await realpath(await assertWritablePath(root, selected));
  if (!/^initiative-.+/.test(path.basename(folder))) throw new CliError('INVALID_BACKLOG', 'Select an initiative-<slug> directory', {path: selected});
  return {initiative: path.relative(root, folder), origin: explicit ? 'explicit' : active ? 'bmad-config' : 'only-candidate'};
}
