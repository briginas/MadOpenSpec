import {withoutFences} from '../../src/markdown.ts';
import {parse as toml} from 'smol-toml';
import {isAlias, isNode, parseDocument, visit} from 'yaml';
import {Budget, report, configPath, fail, Failure, limits, type Code} from './report.ts';
import {digest, type Query} from './session.ts';
import {sources, type Table} from './evidence.ts';
import {backlog} from './tickets.ts';

function table(value: unknown, code: Code = 'INVALID_CONFIG'): Table {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(code);
  return value as Table;
}

// JSON.parse checks grammar, but silently keeps the last spelling of duplicate keys.
function json(text: string) {
  const value: unknown = JSON.parse(text);
  const stack: Set<string>[] = [];
  for (const token of text.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}\[\]]/g)) {
    const t = token[0];
    if (t === '{' || t === '[') {
      if (stack.length >= limits.depth) fail('LIMIT_EXCEEDED');
      stack.push(new Set());
    } else if (t === '}' || t === ']') stack.pop();
    else if (t.endsWith(':')) {
      const key = JSON.parse(t.slice(0, -1));
      const keys = stack.at(-1)!;
      if (keys.has(key)) throw Error();
      keys.add(key);
    }
  }
  return value;
}
function yaml(text: string) {
  const doc = parseDocument(text, {strict: true, uniqueKeys: true, logLevel: 'silent'});
  if (doc.errors.length || doc.warnings.length) throw Error();
  visit(doc, (_, node, path) => {
    if (path.length > limits.depth) fail('LIMIT_EXCEEDED');
    if (isAlias(node) || (isNode(node) && (node.tag || node.anchor))) throw Error();
  });
  return doc.toJS({maxAliasCount: 0});
}

export function parse(file: string, data: Buffer, budget: Budget, code: Code = 'INVALID_CONFIG') {
  try {
    let text = new TextDecoder('utf-8', {fatal: true}).decode(data);
    if (file.endsWith('.md')) {
      const lines = text.split(/\r?\n/);
      if (lines[0]?.trimEnd() !== '---') fail(code);
      const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---');
      if (end < 0) fail(code);
      text = lines.slice(1, end).join('\n');
    }
    const value: unknown = file.endsWith('.json')
      ? json(text)
      : file.endsWith('.toml')
        ? toml(text, {maxDepth: limits.depth, integersAsBigInt: 'asNeeded', unsafeKeyBehaviour: 'throw'})
        : yaml(text);
    function verify(v: unknown, depth: number) {
      budget.charge('nodes', 1);
      if (depth > limits.depth) fail('LIMIT_EXCEEDED');
      if (typeof v === 'bigint' || (typeof v === 'number' && !Number.isSafeInteger(v))) fail(code);
      if (v && typeof v === 'object')
        for (const [key, child] of Object.entries(v)) {
          if (['constructor', '__proto__', 'prototype'].includes(key)) fail(code);
          verify(child, depth + 1);
        }
    }
    verify(value, 0);
    return table(value, code);
  } catch (error) {
    if (error instanceof Failure) throw error;
    if (
      error instanceof RangeError ||
      (error instanceof Error &&
        error.message.startsWith('Invalid TOML document: document contains excessively nested structures'))
    )
      fail('LIMIT_EXCEEDED');
    fail(code);
  }
}

// A checklist is Markdown content, not ticket front matter. Resolve the
// pinned parser relative to this installation, without invoking the CLI.
export async function decodeEvidence(path: string, data: Buffer, budget: Budget, code: Code): Promise<Table> {
  if (code === 'SOURCE_UNREADABLE' && path.endsWith('/spec.md')) {
    try {
      const delta = withoutFences(new TextDecoder('utf-8', {fatal: true}).decode(data));
      return {
        removalOnly:
          /^## REMOVED Requirements\s*$/m.test(delta) &&
          !/^## (?:ADDED|MODIFIED|RENAMED) Requirements\s*$/m.test(delta),
      };
    } catch {
      fail('SOURCE_UNREADABLE');
    }
  }
  if (code !== 'SOURCE_UNREADABLE' || !path.endsWith('/tasks.md')) return parse(path, data, budget, code);
  const parser = new URL('./utils/task-progress.js', import.meta.resolve('@fission-ai/openspec'));
  const {countTasksFromContent} = await import(parser.href);
  try {
    const {total, completed} = countTasksFromContent(new TextDecoder('utf-8', {fatal: true}).decode(data));
    if (!Number.isSafeInteger(total) || !Number.isSafeInteger(completed) || completed < 0 || total < completed)
      fail('SOURCE_UNREADABLE');
    budget.charge('nodes', total);
    return {total, completed, remaining: total - completed};
  } catch (error) {
    if (error instanceof Failure) throw error;
    fail('SOURCE_UNREADABLE');
  }
}

function relative(value: unknown): string {
  if (typeof value !== 'string' || value.split('/').some((s) => !s || s === '.' || s === '..' || /[^ -~]|\\/.test(s)))
    fail('UNSAFE_PATH');
  return value;
}
const method = '.agents/skills/bmod-method/bmod.toml';
const version = '7.2.1';
// Each new inspection pin requires qualification of the matching release archive.
export const inspectionProjectPin = '0.8.1';

function setupSettings(setup: Table) {
  const settings = table(setup.settings, 'SETUP_CONFLICT');
  if (setup.schemaVersion !== 1) fail('SETUP_CONFLICT');
  if (typeof settings.bmadVersion === 'string' && settings.bmadVersion.startsWith('6.')) fail('BMAD6_UNSUPPORTED');
  if (settings.bmadVersion !== version) fail('SETUP_CONFLICT');
  return settings;
}

function verifySetupSteps(setup: Table) {
  if (!Array.isArray(setup.steps)) fail('SETUP_CONFLICT');
  const seen = new Set<string>();
  for (const item of setup.steps) {
    const step = table(item, 'SETUP_CONFLICT');
    const expected =
      step.id === 'bmad' ? version : step.id === 'openspec' ? '2.1.1' :
        step.id === 'mad-openspec-skills' ? inspectionProjectPin : null;
    if (
      typeof step.id !== 'string' ||
      !expected ||
      seen.has(step.id) ||
      step.expected !== expected ||
      (step.actual !== undefined && step.actual !== expected)
    )
      fail('SETUP_CONFLICT');
    seen.add(step.id);
    if (step.id === 'bmad') {
      if (step.installer !== undefined && step.installer !== 'bmad-method@' + version) fail('SETUP_CONFLICT');
      if (step.modules !== undefined) {
        const modules = table(step.modules, 'SETUP_CONFLICT');
        if (modules.method !== version || modules['core-tools'] !== version) fail('SETUP_CONFLICT');
      }
    }
  }
}

export async function selection(
  query: Query,
  budget: Budget,
  decode: (path: string, data: Buffer, code: Code) => Promise<Table> = async (path, data, code) =>
    decodeEvidence(path, data, budget, code),
) {
  const evidence: {op: 'F' | 'L'; path: string; fingerprint: string | null}[] = [];
  async function observe(op: 'F' | 'L', path: string) {
    const result = await query(op, path);
    const fingerprint = result ? result.identity + ':' + digest(result.data) : null;
    return {op, path, fingerprint, data: result?.data};
  }
  async function read(path: string, op: 'F' | 'L' = 'F') {
    const {data, ...record} = await observe(op, path);
    evidence.push(record);
    return data;
  }
  async function verified() {
    for (const old of evidence) {
      const current = await observe(old.op, old.path);
      if (old.fingerprint !== current.fingerprint) fail('SOURCE_CHANGED');
    }
  }
  async function optional(path: string, code: Code = 'INVALID_CONFIG') {
    const bytes = await read(path);
    return bytes === undefined ? undefined : decode(path, bytes, code);
  }

  if (await read('.mad-openspec/migration/pending.json')) fail('MIGRATION_PENDING');
  if (await read('.mad-openspec/bmad-profile-migration', 'L')) fail('SETUP_RECOVERY_REQUIRED');
  const legacy = await optional('_bmad/_config/manifest.yaml', 'SETUP_CONFLICT');
  if (legacy) {
    const v = table(legacy.installation, 'SETUP_CONFLICT').version;
    if (typeof v === 'string' && v.startsWith('6.')) fail('BMAD6_UNSUPPORTED');
    if (v !== version) fail('SETUP_CONFLICT');
  }
  const receipt = await optional('.mad-openspec/setup-state.json', 'SETUP_CONFLICT');
  const settings = receipt && setupSettings(receipt);
  const config = await optional(configPath);
  const registryPath = '.mad-openspec/registry.json';
  if (!config) {
    if (receipt) verifySetupSteps(receipt);
    if (await read(registryPath)) fail('INVALID_REGISTRY');
    await verified();
    return report(null);
  }

  const bmad = table(config.bmad);
  if (typeof bmad.version === 'string' && bmad.version.startsWith('6.')) fail('BMAD6_UNSUPPORTED');
  if (config.madOpenSpecVersion !== inspectionProjectPin) fail('VERSION_MISMATCH');
  if (receipt) verifySetupSteps(receipt);
  const os = table(config.openspec);
  if (
    config.schemaVersion !== 3 ||
    bmad.version !== version ||
    bmad.manifest !== method ||
    'epics' in bmad ||
    'sprintStatus' in bmad
  )
    fail('INVALID_CONFIG');
  if (os.version !== '2.1.1' || os.schema !== 'spec-driven') fail('UNSUPPORTED_SCHEMA');
  if (settings && settings.openspecRoot !== os.root) fail('SETUP_CONFLICT');
  const initiative = relative(bmad.initiative);
  if (!/^initiative-.+/.test(initiative.split('/').at(-1)!)) fail('INVALID_CONFIG');
  let anchors: Table = {};
  if (config.migration !== undefined) {
    const migration = table(config.migration);
    if (
      migration.initiative !== initiative ||
      Object.entries(table(migration.links)).some(
        ([id, hash]) => !/^[1-9]\d*\.[1-9]\d*$/.test(id) || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash),
      )
    )
      fail('INVALID_CONFIG');
    anchors = table(migration.links);
  }
  const evidenceSources = sources(query, decode);
  const registry = await evidenceSources.file(registryPath, 'INVALID_REGISTRY');
  if (registry.value && 'schemaVersion' in registry.value && registry.value.schemaVersion !== 1)
    fail('INVALID_REGISTRY');
  const manifest = table((await optional(method))?.bmod);
  if (manifest.code !== 'method' || manifest.version !== version) fail('INVALID_CONFIG');
  const coreTools = await optional('.agents/skills/bmod-core-tools/bmod.toml');
  if (coreTools && (table(coreTools.bmod).code !== 'core-tools' || table(coreTools.bmod).version !== version))
    fail('SETUP_CONFLICT');
  const store = await optional('_bmad/custom/ticketing-store-config.toml');
  if (store?.tickets !== undefined) {
    const {store: name} = table(store.tickets, 'UNSUPPORTED_STORE');
    if (name !== undefined && name !== 'repo') fail('UNSUPPORTED_STORE');
  }
  for (const path of ['_bmad/config.toml', '_bmad/custom/config.toml', '_bmad/custom/config.user.toml']) {
    const layer = await optional(path);
    if (!layer && path === '_bmad/config.toml') fail('INVALID_CONFIG');
    if (layer?.core === undefined) continue;
    const core = table(layer.core);
    if (core.output_folder !== undefined) {
      if (typeof core.output_folder !== 'string') fail('INVALID_CONFIG');
      const output = relative(core.output_folder.replace(/^\{project-root\}\//, ''));
      if (/[{}]/.test(output)) fail('INVALID_CONFIG');
    }
    if (core.active_initiative !== undefined && typeof core.active_initiative !== 'string') fail('INVALID_CONFIG');
  }
  const base = (os.root === '.' ? '' : relative(os.root) + '/') + 'openspec/';
  const local = await optional(base + 'config.yaml', 'UNSUPPORTED_SCHEMA');
  if (
    !local ||
    'store' in local ||
    ('schema' in local && local.schema !== 'spec-driven') ||
    (await read(base + 'config.yml')) ||
    (await read(base + 'schemas/spec-driven', 'L'))
  )
    fail('UNSUPPORTED_SCHEMA');

  const index = await optional(initiative + '/tickets/tickets.toml', 'INVALID_BACKLOG');
  if (!index || Object.keys(index).some((k) => !['epic', 'entry', 'initiative', 'next_id'].includes(k)))
    fail('INVALID_BACKLOG');
  if ('next_id' in index && (typeof index.next_id !== 'number' || index.next_id < 1)) fail('INVALID_BACKLOG');
  for (const k of ['epic', 'entry', 'initiative']) {
    if (!(k in index)) continue;
    if (!Array.isArray(index[k])) fail('INVALID_BACKLOG');
    if (k !== 'epic' && index[k].length) fail('INVALID_BACKLOG');
  }
  const result = report(initiative);
  await backlog(result, Array.isArray(index.epic) ? index.epic : [], evidenceSources, budget, {
    registry,
    anchors,
    changes: base + 'changes',
  });
  await verified();
  return result;
}
