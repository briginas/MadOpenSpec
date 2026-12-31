// Run only against an installed candidate in a new disposable consumer directory.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {
  chmodSync,
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {digest, session} from './session.ts';
import {configPath, limits, type Report} from './report.ts';
import {inspectionProjectPin, selection} from './selection.ts';
import {cliVersion} from '../../src/version.ts';

const archive = realpathSync(process.argv[2]);
const baseline = realpathSync(process.argv[3]);
const baselineVersion = '0.8.0';
assert.equal(execFileSync(process.execPath, [baseline, '--version'], {encoding: 'utf8'}).trim(), baselineVersion);
const work = mkdtempSync(join(realpathSync(tmpdir()), 'qualify-'));
const cwd = join(work, 'consumer');
mkdirSync(cwd);
const [expectedSha256, expectedIntegrity] = process.argv.slice(4);
const bytes = readFileSync(archive);
const archiveSha256 = digest(bytes);
const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
if (expectedSha256 || expectedIntegrity) {
  assert.equal(archiveSha256, expectedSha256, 'Original archive SHA-256');
  assert.equal(integrity, expectedIntegrity, 'Original archive SHA-512 SRI');
}
const staged = join(work, 'candidate.tgz');
writeFileSync(staged, bytes, {flag: 'wx', mode: 0o400});
console.log({work, sha256: archiveSha256});
execFileSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', staged], {cwd});
const dist = join(cwd, 'node_modules/mad-openspec/dist');
const pins = {cwd, node: realpathSync(process.execPath), entry: join(dist, 'bin/mad-openspec.js')};
const installedVersion = execFileSync(pins.node, [pins.entry, '--version'], {cwd, encoding: 'utf8'}).trim();
assert.equal(installedVersion, cliVersion);
assert.equal(installedVersion, inspectionProjectPin);
const exe = join(dist, 'scripts/inspection/reader');
const pin = JSON.parse(readFileSync(exe + '.json', 'utf8'));
assert.equal(digest(readFileSync(exe)), pin.sha256);
assert.equal(lstatSync(exe).mode & 0o7777, 0o755);
execFileSync('/usr/bin/codesign', ['--verify', '--strict', exe]);
const {refresh} = await import(join(dist, 'scripts/inspection/client.js'));
const {launch}: typeof import('./launch.ts') = await import(join(dist, 'scripts/inspection/launch.js'));
assert.match(readFileSync(join(dist, '../docs/usage.md'), 'utf8'), /## External inspection/);
const examples = JSON.parse(
  readFileSync(new URL('../../test/fixtures/inspection/examples.json', import.meta.url), 'utf8'),
);
assert.deepEqual(JSON.parse(readFileSync(join(dist, 'scripts/inspection/examples.json'), 'utf8')), examples);
const initiative = 'out/initiative-demo';
const index = initiative + '/tickets/tickets.toml';
const config = {
  schemaVersion: 3,
  madOpenSpecVersion: installedVersion,
  bmad: {version: '7.2.1', initiative, manifest: '.agents/skills/bmod-method/bmod.toml'},
  openspec: {root: '.', version: '2.1.1', schema: 'spec-driven'},
};
function put(path: string, text: string) {
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, text);
}
function fixture() {
  const root = mkdtempSync(join(work, 'project-'));
  put(join(root, configPath), JSON.stringify(config));
  put(join(root, config.bmad.manifest), '[bmod]\ncode="method"\nversion="7.2.1"');
  put(join(root, '_bmad/config.toml'), '[core]\noutput_folder="out"');
  put(join(root, 'openspec/config.yaml'), 'schema: spec-driven');
  put(join(root, index), '');
  put(join(root, 'out/initiative-other/tickets/tickets.toml'), '[[epic]]\nid=1');
  return root;
}

function manifest(root: string) {
  const records: [string, bigint, bigint, bigint, bigint, string | null][] = [];
  function walk(file: string) {
    const st = lstatSync(file, {bigint: true});
    records.push([
      file,
      st.ino,
      st.mode,
      st.nlink,
      st.mtimeNs,
      st.isSymbolicLink() ? readlinkSync(file) : st.isFile() && st.mode & 0o400n ? digest(readFileSync(file)) : null,
    ]);
    if (st.isDirectory() && st.mode & 0o400n) for (const name of readdirSync(file).sort()) walk(join(file, name));
  }
  walk(root);
  return records;
}
let runs = 0;
const elapsed: number[] = [];
async function check(root: string, code?: string, example?: number, populated = false) {
  const before = manifest(root);
  const start = performance.now();
  const child = launch(pins, root);
  let stdout = '',
    stderr = '';
  child.stdout.on('data', (data) => (stdout += data));
  child.stderr.on('data', (data) => (stderr += data));
  const [exit] = await once(child, 'close');
  elapsed.push(performance.now() - start);
  assert.deepEqual(manifest(root), before);
  assert.equal(stderr, '');
  assert.equal(exit, code ? 1 : 0, stdout);
  const result: Report = JSON.parse(stdout);
  assert.equal(refresh(root, undefined, Buffer.from(stdout), exit).state, result.availability);
  assert.equal(result.kind, 'initiative-inspection');
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.issues[0]?.code, code, stdout);
  if (code) assert.equal(result.availability, populated ? 'partial' : 'unavailable');
  if (populated) assert.ok(result.stories.length);
  else assert.deepEqual([result.epics, result.stories], [[], []]);
  assert.doesNotMatch(stdout, /SECRET|\/private\//);
  if (example !== undefined) assert.deepEqual(result, examples[example].report);
  ++runs;
  return result;
}
const clean = fixture();
// The first pass fits comfortably. Only the verification pass reaches the
// aggregate limit. A new CLI invocation must start with a fresh allowance.
const boundary = fixture();
for (const path of [
  configPath,
  config.bmad.manifest,
  '_bmad/config.toml',
  'openspec/config.yaml',
  index,
  '_bmad/custom/config.toml',
  '_bmad/custom/config.user.toml',
  '_bmad/custom/ticketing-store-config.toml',
]) {
  const file = join(boundary, path);
  const prefix = path.startsWith('_bmad/custom/') ? '' : readFileSync(file, 'utf8');
  const content = prefix + (path === configPath ? '' : '\n#');
  put(file, content.padEnd(limits.file, path === configPath ? ' ' : '#'));
}
await check(boundary, undefined, 0);
const registry = join(boundary, '.mad-openspec/registry.json');
put(registry, '{"schemaVersion":1,"stories":{}}');
await check(boundary, 'LIMIT_EXCEEDED');
rmSync(registry);
await check(boundary, undefined, 0);
const outside = join(work, 'outside');
put(outside, 'SECRET');
for (const file of [
  'preload.js',
  'node_modules/yaml/index.js',
  'node_modules/smol-toml/index.js',
  '_bmad/method/scripts/tickets.py',
  '_bmad/method/scripts/frontmatter.py',
  'bin/python3',
  'bin/openspec',
  'bin/node',
]) {
  const path = join(clean, file);
  put(
    path,
    file.endsWith('.js')
      ? 'throw Error("SECRET")'
      : file.endsWith('.py')
        ? 'raise Exception("SECRET")'
        : '#!/bin/sh\necho SECRET >&2\nexit 1',
  );
  chmodSync(path, 0o755);
}
const saved = process.env;
try {
  process.env = {
    PATH: join(clean, 'bin'),
    NODE_OPTIONS: '--require=' + join(clean, 'preload.js'),
    NODE_PATH: clean,
    PYTHONPATH: clean,
  };
  await check(clean, undefined, 0);
} finally {
  process.env = saved;
}
const disconnected = fixture();
rmSync(join(disconnected, configPath));
await check(disconnected, undefined, 1);
put(join(disconnected, '.mad-openspec/registry.json'), '{}');
await check(disconnected, 'INVALID_REGISTRY');
const malformed = fixture();
put(join(malformed, configPath), 'SECRET');
await check(malformed, 'INVALID_CONFIG', 3);
for (const args of [[], ['--root', clean], ['--root', 'relative', '--json'], ['--json']]) {
  const result = spawnSync(pins.node, [pins.entry, 'inspect', ...args], {cwd, env: {}, encoding: 'utf8'});
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Usage:/);
}
const broken = fixture();
chmodSync(broken, 0);
try {
  await check(broken, 'SOURCE_UNREADABLE');
} finally {
  chmodSync(broken, 0o700);
}
for (const [path, value, code] of [
  ['.mad-openspec/migration/pending.json', '{', 'MIGRATION_PENDING'],
  ['_bmad/_config/manifest.yaml', 'installation: { version: 6.0.0 }', 'BMAD6_UNSUPPORTED'],
  [configPath, JSON.stringify({...config, madOpenSpecVersion: undefined}), 'VERSION_MISMATCH'],
  [configPath, JSON.stringify({...config, madOpenSpecVersion: '0.7.1'}), 'VERSION_MISMATCH'],
  [configPath, JSON.stringify({...config, madOpenSpecVersion: 'unknown'}), 'VERSION_MISMATCH'],
  [index, '#'.repeat(limits.file + 1), 'LIMIT_EXCEEDED'],
  [index, 'a=' + '['.repeat(34) + ']'.repeat(34), 'LIMIT_EXCEEDED'],
  [index, 'a=[' + '1,'.repeat(limits.nodes) + ']', 'LIMIT_EXCEEDED'],
  [index, '[[epic]]\nid=1', 'INVALID_BACKLOG'],
  ['_bmad/custom/ticketing-store-config.toml', '[tickets]\nstore="external"', 'UNSUPPORTED_STORE'],
  ['openspec/config.yaml', 'store: remote', 'UNSUPPORTED_SCHEMA'],
  [
    '.mad-openspec/setup-state.json',
    '{"settings":{"bmadVersion":"7.2.1"},"steps":[],"schemaVersion":2}',
    'SETUP_CONFLICT',
  ],
]) {
  const root = fixture();
  put(join(root, path), value);
  await check(root, code);
}
const history = fixture();
put(join(history, 'archive-v6/epics.md'), 'BMAD 6');
put(join(history, index), '#'.repeat(limits.file));
await check(history, undefined, 0);
const missing = exe + '.missing';
renameSync(exe, missing);
try {
  await check(clean, 'READER_UNAVAILABLE');
  put(exe, '#!/bin/sh\necho SECRET');
  chmodSync(exe, 0o755);
  await check(clean, 'READER_UNAVAILABLE');
} finally {
  renameSync(missing, exe);
}
chmodSync(exe, 0o644);
try {
  await check(clean, 'READER_UNAVAILABLE');
} finally {
  chmodSync(exe, 0o755);
}
const metadata = readFileSync(exe + '.json');
try {
  for (const mismatch of [{arch: 'unsupported'}, {node: 'v0.0.0'}]) {
    writeFileSync(exe + '.json', JSON.stringify({...pin, ...mismatch}));
    await check(clean, 'UNSUPPORTED_PLATFORM');
  }
} finally {
  writeFileSync(exe + '.json', metadata);
}

for (const variant of ['symlink', 'dangling', 'hard', 'fifo', 'case', 'socket']) {
  const root = fixture();
  const leaf = join(root, configPath);
  const server = createServer();
  if (variant === 'case') renameSync(leaf, join(root, '.mad-openspec/Config.json'));
  else {
    rmSync(leaf);
    if (variant === 'symlink') symlinkSync(outside, leaf);
    if (variant === 'dangling') symlinkSync(outside + '-missing', leaf);
    if (variant === 'hard') linkSync(outside, leaf);
    if (variant === 'fifo') execFileSync('/usr/bin/mkfifo', [leaf]);
    if (variant === 'socket') {
      server.listen(leaf);
      await once(server, 'listening');
    }
  }
  try {
    await check(root, 'UNSAFE_PATH');
  } finally {
    if (server.listening) server.close();
  }
}

const signal = new AbortController().signal;
const alias = join(work, 'alias');
symlinkSync(clean, alias);
await check(alias, 'UNSAFE_PATH');
for (const bad of [
  '../' + configPath,
  '/' + configPath,
  './' + configPath,
  '_bmad//config.toml',
  'unrelated',
  '_bmad/./config.toml',
  'é/openspec/config.yaml',
])
  await assert.rejects(
    session(exe, clean, (q) => q('F', bad), signal),
    {code: 'UNSAFE_PATH'},
  );
const swapped = fixture();
renameSync(swapped, swapped + '-original');
mkdirSync(swapped);
await check(swapped, undefined, 1);
for (const target of ['', '.mad-openspec', configPath]) {
  for (const onRead of [1, 2]) {
    const root = fixture();
    let seen = 0;
    await assert.rejects(
      session(
        exe,
        root,
        (query, budget) =>
          selection(async (op, path) => {
            if (path === configPath && ++seen === onRead) {
              const original = join(root, target);
              renameSync(original, root + '-moved');
              symlinkSync(outside, original);
            }
            return query(op, path);
          }, budget),
        signal,
      ),
      (e) => ['UNSAFE_PATH', 'SOURCE_CHANGED'].includes((e as Error & {code: string}).code),
    );
  }
}
const directory = fixture();
const schemas = join(directory, 'openspec/schemas');
put(join(schemas, 'a'), '');
await session(
  exe,
  directory,
  async (query) => {
    assert.equal((await query('L', 'openspec/schemas'))?.data.toString(), 'a\0');
    renameSync(schemas, directory + '-moved');
    symlinkSync(directory + '-moved', schemas);
    await query('L', 'openspec/schemas');
  },
  signal,
).then(
  () => assert.fail(),
  (e) => assert.equal(e.code, 'UNSAFE_PATH'),
);
assert.equal(readFileSync(outside, 'utf8'), 'SECRET');
console.log({
  runs,
  clean,
  malformed,
  disconnected,
  reader: exe,
  maxMs: Math.ceil(Math.max(...elapsed)),
  medianMs: Math.ceil(elapsed.sort((a, b) => a - b)[Math.floor(elapsed.length / 2)]),
});
for (const onList of [1, 2]) {
  const root = fixture();
  const dir = join(root, 'openspec/schemas');
  put(join(dir, 'a'), '');
  let seen = 0;
  await assert.rejects(
    session(
      exe,
      root,
      async (query) => {
        await query('L', 'openspec/schemas');
        await query('L', 'openspec/schemas');
      },
      signal,
      undefined,
      () => {
        if (++seen === onList) {
          renameSync(dir, root + '-moved');
          put(join(root + '-moved', 'SECRET'), '');
          mkdirSync(dir);
        }
      },
    ),
    {code: 'SOURCE_CHANGED'},
  );
}
const over = fixture();
put(join(over, index), '#'.repeat(limits.file));
await assert.rejects(
  session(
    exe,
    over,
    async (query) => {
      for (let n = 0; n < 17; n++) await query('F', index);
    },
    signal,
  ),
  {code: 'LIMIT_EXCEEDED'},
);
const crowded = fixture();
for (let i = 0; i <= limits.entries; i++) put(join(crowded, 'openspec/schemas', String(i)), '');
await assert.rejects(
  session(exe, crowded, (q) => q('L', 'openspec/schemas'), signal),
  {code: 'LIMIT_EXCEEDED'},
);
const cancel = new AbortController();
await assert.rejects(
  session(
    exe,
    directory + '-moved',
    async (query) => {
      cancel.abort();
      await query('F', configPath);
    },
    cancel.signal,
  ),
  {code: 'READER_UNAVAILABLE'},
);
const changed = fixture();
await assert.rejects(
  session(
    exe,
    changed,
    async (query) => {
      const first = await query('F', configPath);
      assert.ok(first);
      linkSync(join(changed, configPath), changed + '-link');
      await query('F', configPath);
    },
    signal,
  ),
  {code: 'UNSAFE_PATH'},
);
console.log('Reader substitution, cancellation and link checks passed.');

// Compare ordinary workflows only on trusted reference copies.
const {copyPlanningInstallation, nativeTickets} = await import('../../test/helpers/upgrade.ts');
const trusted = mkdtempSync(join(work, 'reference-'));
await copyPlanningInstallation(trusted);
await nativeTickets(trusted);
put(join(trusted, 'openspec/config.yaml'), 'schema: spec-driven');
function status(entry: string) {
  const before = manifest(trusted);
  const result = spawnSync(pins.node, [entry, 'status', '--json'], {
    cwd: trusted,
    encoding: 'utf8',
    env: {...process.env, OPENSPEC_TELEMETRY: '0'},
  });
  assert.deepEqual(manifest(trusted), before);
  return {exit: result.status, report: JSON.parse(result.stdout), stderr: result.stderr};
}
const normal = realpathSync('dist/bin/mad-openspec.js');
const original = status(normal);
assert.equal(original.exit, 0);
assert.equal(original.report.schemaVersion, 1);
assert.ok(original.report.stories.length);
assert.deepEqual(status(pins.entry), original);
put(join(trusted, configPath), JSON.stringify({...config, madOpenSpecVersion: '9.9.9'}));
const mismatch = status(normal);
assert.equal(mismatch.exit, 1);
assert.ok(mismatch.report.issues.some((issue: {code: string}) => issue.code === 'VERSION_MISMATCH'));
assert.deepEqual(status(pins.entry), mismatch);
assert.equal(spawnSync(pins.node, [normal, 'inspect', '--root', trusted, '--json'], {cwd: trusted}).status, 2);
console.log('Ordinary status, discovery, disabled default build and version checks passed.');

// The same numeric IDs exist in both trees. Only the saved one may contribute.
const epic = initiative + '/tickets/epic-demo';
const tickets = epic + '/tickets';
const plan = tickets + '/story-refresh-plan.md';
function populatedFixture() {
  const root = fixture();
  const data = {
    [index]: '[[epic]]\nid=1\nslug="epic-demo"\ntitle="Demo"\n',
    [epic + '/epic-demo.md']: '---\ntype: epic\n---\n',
    [tickets + '/tickets.toml']: '[[entry]]\nid=1\ntype="story"\ntitle="Refresh"\n',
    [tickets + '/story-refresh.md']: '---\ntype: story\nid: 1\n---\n',
    [plan]: '---\nticket: 1\nstatus: in-review\n---\n',
  };
  for (const [path, body] of Object.entries(data)) {
    put(join(root, path), body);
    put(join(root, path.replace('initiative-demo', 'initiative-other')), body.replace('Refresh', 'SECRET'));
  }
  put(join(root, '_bmad/method/scripts/tickets.py'), 'raise Exception("SECRET")');
  return root;
}
const populated = populatedFixture();
const selected = await check(populated, undefined, undefined, true);
assert.equal(selected.availability, 'complete');
assert.equal(selected.stories.length, 1);
assert.equal(selected.stories[0].title, 'Refresh');
assert.equal(selected.stories[0].ticket.planStatus, 'in-review');
assert.equal(selected.stories[0].ticket.initiative, initiative);
const denied = populatedFixture();
const deniedPlan = join(denied, plan);
const expected = digest(readFileSync(deniedPlan));
chmodSync(deniedPlan, 0);
try {
  await check(denied, 'SOURCE_UNREADABLE', 2, true);
} finally {
  chmodSync(deniedPlan, 0o600);
}
assert.equal(digest(readFileSync(deniedPlan)), expected);
put(join(denied, index), 'broken');
await check(denied, 'INVALID_BACKLOG');
const unsafeTicket = populatedFixture();
renameSync(join(unsafeTicket, plan), unsafeTicket + '-original');
symlinkSync(outside, join(unsafeTicket, plan));
await check(unsafeTicket, 'UNSAFE_PATH', undefined, true);

for (const stage of ['read', 'bound', 'late', 'replace'])
  for (const pass of [1, 2]) {
    const root = populatedFixture();
    let hits = 0,
      lists = 0;
    const target = join(root, stage === 'bound' ? tickets : plan);
    if (stage === 'late') renameSync(target, root + '-held');
    const before = manifest(root);
    let snapshot = before;
    function change() {
      if (stage === 'late') renameSync(root + '-held', target);
      else {
        renameSync(target, root + '-held');
        if (stage === 'replace') put(target, readFileSync(root + '-held', 'utf8'));
        else symlinkSync(stage === 'bound' ? root + '-held' : outside, target);
      }
      snapshot = manifest(root);
    }
    const r = await session(
      exe,
      root,
      (query, budget) =>
        selection(async (op, path) => {
          const watched = stage === 'late' ? tickets : plan;
          if (stage !== 'bound' && watched === path && ++hits === pass) change();
          return query(op, path);
        }, budget),
      signal,
      undefined,
      () => {
        if (stage === 'bound' && ++lists === 2 * pass) change();
      },
    );
    assert.notEqual(before, snapshot);
    assert.deepEqual(manifest(root), snapshot);
    assert.doesNotMatch(JSON.stringify(r), /SECRET/);
    if (pass === 1 && (stage === 'replace' || stage === 'late')) assert.equal(r.availability, 'complete');
    else {
      assert.ok(
        r.issues.some((i) => i.code === (stage === 'read' && pass === 1 ? 'UNSAFE_PATH' : 'SOURCE_CHANGED')),
        JSON.stringify(r),
      );
      assert.ok(r.stories.every((row) => row.bmadStatus === null));
    }
  }
assert.equal(readFileSync(outside, 'utf8'), 'SECRET');
console.log({runs, populated, denied, unsafeTicket});
console.log('Populated, partial, loss of index and ticket substitutions passed.');

const changes = 'openspec/changes';
const active = changes + '/story-1-1';
const checklist = active + '/tasks.md';
const marker = active + '/.mad-openspec-link.json';
const reg = '.mad-openspec/registry.json';
const {ownershipHash} = await import('../../src/state.ts');
function linkedFixture(migrated = false) {
  const root = populatedFixture();
  const original = migrated
    ? {statusKey: '1-1-old', source: 'legacy.md', storyFile: null, hashes: {'legacy.md': 'c'.repeat(64)}}
    : undefined;
  const link = {
    source: tickets + '/tickets.toml',
    storyFile: tickets + '/story-refresh.md',
    statusKey: initiative + '#1.1',
    changeId: 'story-1-1',
    inputHash: 'a'.repeat(64),
    phase: 'active' as const,
    archivePath: null,
    receipt: null,
    original,
  };
  if (original) {
    put(
      join(root, configPath),
      JSON.stringify({...config, migration: {initiative, links: {'1.1': ownershipHash(link)}}}),
    );
    const file = join(root, link.source);
    put(file, readFileSync(file, 'utf8') + 'v6_key="1-1-old"\n');
  }
  put(join(root, reg), JSON.stringify({schemaVersion: 1, stories: {'1.1': link}}));
  put(
    join(root, marker),
    JSON.stringify({
      schemaVersion: 1,
      storyId: '1.1',
      source: original?.source ?? link.source,
      changeId: link.changeId,
      inputHash: link.inputHash,
    }),
  );
  put(join(root, active, '.openspec.yaml'), 'schema: spec-driven');
  put(join(root, checklist), '- [x] first\n  + [~] nested\n1) [] last');
  mkdirSync(join(root, changes, 'archive'));
  put(join(root, 'node_modules/@fission-ai/openspec/dist/utils/task-progress.js'), 'throw Error("SECRET")');
  return root;
}
const linked = linkedFixture();
await check(linked, undefined, 4, true);
await check(linkedFixture(true), undefined, 4, true);
const damaged = linkedFixture();
put(join(damaged, checklist), '');
assert.deepEqual((await check(damaged, 'EMPTY_TASKS', undefined, true)).stories[0].tasks, {
  total: 0,
  completed: 0,
  remaining: 0,
});
rmSync(join(damaged, checklist));
assert.equal((await check(damaged, 'SOURCE_UNREADABLE', undefined, true)).stories[0].tasks, null);
put(join(damaged, reg), '{');
assert.equal((await check(damaged, 'INVALID_REGISTRY', undefined, true)).stories[0].linkState, 'unknown');
const substituted = linkedFixture();
rmSync(join(substituted, checklist));
symlinkSync(outside, join(substituted, checklist));
assert.equal((await check(substituted, 'UNSAFE_PATH', undefined, true)).stories[0].linkState, 'linked');

for (const watched of [reg, changes, changes + '/archive', marker, active + '/.openspec.yaml', checklist]) {
  for (const pass of [1, 2]) {
    const root = linkedFixture();
    let hits = 0,
      bound = false;
    const target = join(root, watched);
    const directory = watched === changes || watched === changes + '/archive';
    let snapshot = manifest(root);
    function substitute() {
      renameSync(target, root + '-held');
      symlinkSync(directory ? root + '-held' : outside, target);
      snapshot = manifest(root);
    }
    const result = await session(
      exe,
      root,
      (query, budget) =>
        selection(async (op, path) => {
          const change = path === watched && ++hits === pass;
          bound = change && directory;
          if (change && !directory) substitute();
          return query(op, path);
        }, budget),
      signal,
      undefined,
      () => {
        if (bound) substitute();
      },
    );
    assert.deepEqual(manifest(root), snapshot);
    assert.equal(result.availability, 'partial');
    assert.ok(
      result.issues.some((i) => i.code === (pass === 2 || directory ? 'SOURCE_CHANGED' : 'UNSAFE_PATH')),
      JSON.stringify(result),
    );
    assert.equal(result.stories[0].tasks, null);
    assert.equal(result.stories[0].bmadStatus, 'in-review');
    assert.doesNotMatch(JSON.stringify(result), /SECRET/);
  }
}
assert.equal(readFileSync(outside, 'utf8'), 'SECRET');
console.log({runs, linked, substituted, reader: pin});
console.log('Native and migrated ownership, task counts, registry damage and workflow substitutions passed.');

const dated = '2026-01-03-story-1-1';
const archived = changes + '/archive/' + dated;
const main = 'openspec/specs/nested/example/spec.md';
const delta = archived + '/specs/nested/example/spec.md';
function archiveFixture(phase = 'closed', migrated = false, legacy = false) {
  const root = linkedFixture(migrated);
  renameSync(join(root, active), join(root, archived));
  put(join(root, plan), '---\nticket: 1\nstatus: done\n---\n');
  put(join(root, archived, 'tasks.md'), '- [x] first\n- [x] second\n');
  put(join(root, archived, 'notes.txt'), 'notes');
  put(join(root, main), 'original');
  if (!legacy) put(join(root, delta), '## ADDED Requirements\n');
  const registry = JSON.parse(readFileSync(join(root, reg), 'utf8'));
  const deltaHashes: Record<string, string> = {};
  for (const name of readdirSync(join(root, archived), {recursive: true, encoding: 'utf8'})) {
    const file = join(root, archived, name);
    if (lstatSync(file).isFile()) deltaHashes[name] = digest(readFileSync(file));
  }
  Object.assign(registry.stories['1.1'], {
    phase,
    archivePath: archived,
    receipt: {
      archive: {change: 'story-1-1', archivedAs: dated, path: archived, specsUpdated: true},
      deltaHashes,
      mainSpecs: {[main]: digest(readFileSync(join(root, main)))},
      tasks: {total: 2, completed: 2, remaining: 0},
    },
  });
  put(join(root, reg), JSON.stringify(registry));
  return root;
}
for (const migrated of [false, true]) {
  const root = archiveFixture('closed', migrated);
  put(join(root, main), 'later');
  await check(root, undefined, 5, true);
}
await check(archiveFixture('closed', true, true), undefined, 5, true);
await check(archiveFixture('archived', false, true), 'RECOVERY_REQUIRED', undefined, true);
const pending = archiveFixture('archived');
await check(pending, 'BMAD_UPDATE_PENDING', 6, true);
const beforePlan = archiveFixture('archived');
rmSync(join(beforePlan, plan));
assert.equal((await check(beforePlan, 'BMAD_UPDATE_PENDING', undefined, true)).stories[0].closure, 'open');
put(join(beforePlan, main), 'changed');
assert.equal((await check(beforePlan, 'RECOVERY_REQUIRED', undefined, true)).stories[0].closure, 'unknown');
const wrong = archiveFixture();
put(join(wrong, reg), readFileSync(join(wrong, reg), 'utf8').replace('"total":2', '"total":1'));
await check(wrong, 'INVALID_TASK_RECEIPT', 7, true);
const swappedMarker = archiveFixture('closed', true);
put(
  join(swappedMarker, archived, '.mad-openspec-link.json'),
  readFileSync(join(swappedMarker, archived, '.mad-openspec-link.json'), 'utf8').replace('story-1-1', 'story-1-2'),
);
assert.equal((await check(swappedMarker, 'CHANGE_CONFLICT', undefined, true)).stories[0].linkState, 'unknown');
const unsafeArchive = archiveFixture('archived');
rmSync(join(unsafeArchive, delta));
symlinkSync(outside, join(unsafeArchive, delta));
assert.equal((await check(unsafeArchive, 'UNSAFE_PATH', undefined, true)).stories[0].tasks, null);
for (const watched of [
  archived,
  archived + '/specs/nested',
  archived + '/notes.txt',
  archived + '/tasks.md',
  delta,
  main,
]) {
  for (const pass of [1, 2]) {
    const root = archiveFixture('archived');
    const target = join(root, watched);
    let hits = 0,
      bound = false,
      changed = false;
    let snapshot = manifest(root);
    function substitute() {
      renameSync(target, root + '-held');
      symlinkSync(bound ? root + '-held' : outside, target);
      changed = true;
      snapshot = manifest(root);
    }
    const result = await session(
      exe,
      root,
      (query, budget) =>
        selection(async (op, path) => {
          const change = path === watched && ++hits === pass;
          bound = change && op === 'L';
          if (change && !bound) substitute();
          return query(op, path);
        }, budget),
      signal,
      undefined,
      () => {
        if (bound) substitute();
      },
    );
    assert.ok(changed);
    assert.deepEqual(manifest(root), snapshot);
    assert.equal(result.availability, 'partial');
    const row = result.stories[0];
    assert.equal(row.closure, 'unknown');
    assert.equal(row.bmadStatus, 'done');
    assert.equal(row.tasks?.total ?? null, watched === main ? 2 : null);
    assert.ok(
      row.issues.some(
        (i) =>
          i.path === watched &&
          i.code ===
            (pass === 2 || watched === archived || watched.endsWith('/nested') ? 'SOURCE_CHANGED' : 'UNSAFE_PATH'),
      ),
      JSON.stringify(row),
    );
    assert.doesNotMatch(JSON.stringify(result), /SECRET/);
  }
}
assert.equal(readFileSync(outside, 'utf8'), 'SECRET');
console.log({runs, pending, unsafeArchive, maximumMs: Math.ceil(Math.max(...elapsed))});
console.log('Archive receipts, pending writes, legacy evidence and archive substitutions passed.');

// Exercise the last two packaged examples at the same physical project path.
const blocked = linkedFixture();
function addDependent(root: string) {
  const path = join(root, tickets, 'tickets.toml');
  put(path, readFileSync(path, 'utf8') + '[[entry]]\nid=2\ntype="story"\ntitle="Review"\nafter=[1]\n');
}
addDependent(blocked);
await check(blocked, undefined, 8, true);
const repaired = archiveFixture();
addDependent(repaired);
renameSync(blocked, blocked + '-active');
renameSync(repaired, blocked);
await check(blocked, undefined, 9, true);
console.log({blocked, activeRoot: blocked + '-active'});

const dense = populatedFixture();
put(
  join(dense, tickets, 'tickets.toml'),
  Array.from(
    {length: 85},
    (_, i) =>
      '[[entry]]\nid=' +
      (i + 1) +
      '\ntype="story"\ntitle="Dense"\nafter=' +
      JSON.stringify(Array.from({length: i}, (_, j) => j + 1)) +
      '\n',
  ).join(''),
);
await check(dense, 'LIMIT_EXCEEDED');

// Exercise protocol rejection in the installed session in isolation. Never
// replace the CLI trust pins or accept a project-provided reader.
const installed = await import(join(dist, 'scripts/inspection/session.js'));
for (const bytes of ['00000001', '000000140000000200000000000000000000000000000001']) {
  const fake = join(work, 'bad-frame');
  put(fake, '#!' + pins.node + '\nprocess.stdout.write(Buffer.from("' + bytes + '","hex"))\n');
  chmodSync(fake, 0o755);
  await assert.rejects(
    installed.session(fake, clean, async () => assert.fail(), signal),
    {code: 'READER_UNAVAILABLE'},
  );
}

const {frozen, index: referenceIndex} = await import('../../test/helpers/upgrade.ts');
const setupPath = '.mad-openspec/setup-state.json';
for (const migrated of [false, true]) {
  const reference = mkdtempSync(join(work, 'parity-'));
  await copyPlanningInstallation(reference);
  for (const name of ['guide', 'prepare', 'apply', 'close']) {
    const skill = `skills/mad-openspec-${name}/SKILL.md`;
    put(join(reference, '.agents', skill), readFileSync(join(dirname(baseline), '../..', skill), 'utf8'));
  }
  if (migrated) {
    for (const [name, value] of Object.entries(frozen)) {
      put(
        join(reference, name),
        name === configPath || name === setupPath ? value.replaceAll('0.5.1', baselineVersion) : value,
      );
    }
  } else {
    await nativeTickets(reference, true);
    put(join(reference, 'openspec/config.yaml'), 'schema: spec-driven');
    put(
      join(reference, configPath),
      JSON.stringify({
        ...config, madOpenSpecVersion: baselineVersion, bmad: {...config.bmad, initiative: '_bmad-output/initiative-demo'},
      }),
    );
    put(join(reference, setupPath), frozen[setupPath].replaceAll('0.5.1', baselineVersion));
    const input = JSON.parse(readFileSync(new URL('../../test/fixtures/change-input.json', import.meta.url), 'utf8'));
    input.story.source = referenceIndex;
    input.references = [];
    put(join(reference, 'input.json'), JSON.stringify(input));
    execFileSync(pins.node, [baseline, 'change', 'create', '--story', '1.2', '--input', 'input.json'], {
      cwd: reference, env: {...process.env, OPENSPEC_TELEMETRY: '0'},
    });
  }
  const ordinary = (entry: string, args: string[], readOnly = true) => {
    const before = manifest(reference);
    const cmd = spawnSync(pins.node, [entry, ...args, '--json'], {
      cwd: reference,
      encoding: 'utf8',
      env: {...process.env, OPENSPEC_TELEMETRY: '0'},
    });
    if (readOnly) assert.deepEqual(manifest(reference), before);
    return {exit: cmd.status, report: JSON.parse(cmd.stdout), stderr: cmd.stderr};
  };
  const args = ['change', 'check', '--story', '1.2'];
  const expected = ordinary(baseline, ['status']);
  const targeted = ordinary(baseline, args);
  await check(reference, 'VERSION_MISMATCH');
  assert.equal(ordinary(pins.entry, ['status']).report.issues[0]?.code, 'VERSION_MISMATCH');
  const preview = ordinary(pins.entry, ['update', '--dry-run']);
  assert.equal(preview.exit, 0, JSON.stringify(preview.report));
  assert.equal(preview.report.previousVersion, baselineVersion);
  assert.equal(preview.report.cliVersion, installedVersion);
  const changedPaths: string[] = preview.report.files;
  for (const path of [configPath, setupPath]) assert.ok(changedPaths.includes(path));
  const unaffected = () => manifest(reference).filter(([path, , mode]) =>
    (mode & 0o170000n) !== 0o040000n && !changedPaths.includes(relative(reference, path)));
  const retained = unaffected();
  const oldConfig = readFileSync(join(reference, configPath), 'utf8');
  const oldSetup = readFileSync(join(reference, setupPath), 'utf8');
  const updated = ordinary(pins.entry, ['update'], false);
  assert.equal(updated.exit, 0, JSON.stringify(updated.report));
  assert.deepEqual(updated.report.files, changedPaths);
  assert.deepEqual(unaffected(), retained);
  assert.deepEqual(
    JSON.parse(readFileSync(join(reference, configPath), 'utf8')),
    JSON.parse(oldConfig.replaceAll(baselineVersion, installedVersion)),
  );
  assert.deepEqual(
    JSON.parse(readFileSync(join(reference, setupPath), 'utf8')),
    JSON.parse(oldSetup.replaceAll(baselineVersion, installedVersion)),
  );
  assert.deepEqual(ordinary(pins.entry, ['update']).report.files, []);
  assert.deepEqual(ordinary(pins.entry, ['status']), expected);
  assert.equal(expected.exit, 0, JSON.stringify(expected.report.issues));
  const passive = await check(reference, undefined, undefined, true);
  assert.equal(passive.stories.length, expected.report.stories.length);
  for (const [i, row] of passive.stories.entries()) {
    const other = expected.report.stories[i];
    for (const field of [
      'storyId',
      'title',
      'bmadStatus',
      'ticket',
      'workflowState',
      'phase',
      'archivePath',
      'changeId',
      'tasks',
      'dependencyState',
      'dependsOn',
      'epicGates',
      'blockedBy',
    ] as const)
      assert.deepEqual(row[field], other[field], field + ' ' + row.storyId);
    assert.equal(row.closure, other.workflowState === 'done' ? 'closed' : 'open');
  }
  assert.deepEqual(ordinary(pins.entry, args), targeted);
  assert.equal(targeted.exit, migrated ? 0 : 1);
  assert.deepEqual(targeted.report.blockedBy, passive.stories[1].blockedBy);
  console.log({reference, migrated, exit: targeted.exit, states: passive.stories.map((s) => s.dependencyState)});
}
console.log({runs, maximumMs: Math.ceil(Math.max(...elapsed))});
console.log('QUALIFICATION_METRICS ' + JSON.stringify({
  runs, maximumMs: Math.ceil(Math.max(...elapsed)), limits, consumer: cwd,
}));
