import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {report, type Report} from '../scripts/inspection/report.ts';
import {run} from '../scripts/inspection/entry.ts';
import {fail, response} from '../scripts/inspection/report.ts';
import {launch} from '../scripts/inspection/launch.ts';
import {realpathSync} from 'node:fs';
import {Budget, limits, configPath, Failure} from '../scripts/inspection/report.ts';
import {parse, selection} from '../scripts/inspection/selection.ts';
import {session, type Query} from '../scripts/inspection/session.ts';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {cliVersion, setupStatePath, workflowUpgradeSources} from '../src/version.ts';

const examples: {exit: number; report: Report}[] = JSON.parse(
  readFileSync(new URL('./fixtures/inspection/examples.json', import.meta.url), 'utf8'),
);

import {decode, refresh} from '../scripts/inspection/client.ts';

test('refresh rejects bad responses and isolates stale snapshots by project', () => {
  const previous = {project: 'A', report: examples[8].report};
  const run = (r: unknown, exit: number | null = 0, project = 'A') =>
    refresh(project, previous, Buffer.from(JSON.stringify(r)), exit);
  for (const value of [null, 2, 1]) assert.equal(run(previous.report, value).state, 'transport-failure');
  for (const bad of [
    {schemaVersion: 1, summary: {}, stories: []},
    {...previous.report, kind: 'status'},
  ]) {
    assert.equal(run(bad).current, null);
    assert.equal(run(bad).stale, previous.report);
    assert.equal(run(bad, 0, 'B').stale, null);
  }
  for (const field of ['phase', 'storyId', 'title', 'chain', 'bmadStatus']) {
    const bad = structuredClone(previous.report);
    Object.assign(bad.stories[1].blockedBy[0], {[field]: 42});
    assert.equal(run(bad).state, 'transport-failure');
  }
  assert.equal(refresh('A', previous, Buffer.from([255]), 0).state, 'transport-failure');
  for (const {report, exit} of examples) {
    const next = run(report, exit);
    assert.equal(next.state, report.availability);
    assert.deepEqual(next.stale, next.state === 'unavailable' ? previous.report : null);
    assert.deepEqual(next.current, ['complete', 'partial'].includes(next.state) ? report : null);
  }
});

test('inspection examples and incompatible responses', () => {
  for (const {report: r, exit} of examples) {
    decode(JSON.stringify({...r, extra: 1}), exit);
    assert.throws(() => decode(JSON.stringify(r), 1 - exit));
    for (const key of Object.keys(r)) assert.throws(() => decode(JSON.stringify({...r, [key]: undefined}), exit));
    for (const patch of [{kind: 'status'}, {schemaVersion: 2}, {availability: 'unknown'}, {stories: {}}, {inputs: {}}])
      assert.throws(() => decode(JSON.stringify({...r, ...patch}), exit));
  }
  assert.throws(() => decode('{', 1));
  assert.deepEqual(report('out/initiative-demo'), examples[0].report);
  assert.deepEqual(report(null), examples[1].report);
  assert.deepEqual(report(null, 'INVALID_CONFIG'), examples[3].report);
  const partial = structuredClone(examples[2].report);
  assert.equal(partial.stories[0].tasks, null);
  assert.equal(partial.stories[0].dependencyState, 'unknown');
  assert.equal(partial.stories[0].linkState, 'unlinked');
  for (const remaining of [-1, 0, 1.5, 3]) {
    const invalid = structuredClone(examples[4].report);
    invalid.stories[0].tasks!.remaining = remaining;
    assert.throws(() => decode(JSON.stringify(invalid), 0));
  }
  for (const patch of [{phase: 'active'}, {tasks: null}, {bmadStatus: 'built'}, {archivePath: null}]) {
    const invalid = structuredClone(examples[5].report);
    Object.assign(invalid.stories[0], patch);
    assert.throws(() => decode(JSON.stringify(invalid), 0));
  }
  const malformed = structuredClone(partial);
  malformed.stories[0].dependsOn = [42 as unknown as string];
  assert.throws(() => decode(JSON.stringify(malformed), 1));
  partial.stories[0].ticket.initiative = 'out/initiative-other';
  assert.throws(() => decode(JSON.stringify(partial), 1));
});

test('invalid syntax never calls inspection', async () => {
  for (const args of [
    [],
    ['--json'],
    ['--root', '/a'],
    ['--root', 'a', '--json'],
    ['--root', '/a', '--json', '--extra'],
  ])
    assert.deepEqual(await run(args, async () => assert.fail()), {exit: 2, json: null});
});
test('refuse unsafe launch conditions before spawn', () => {
  const pins = {
    node: realpathSync(process.execPath),
    entry: realpathSync(import.meta.filename),
    cwd: realpathSync('.'),
  };
  for (const root of [pins.cwd, 'relative', '/', '/a/../b']) assert.throws(() => launch(pins, root));
  assert.throws(() => launch({...pins, node: 'node'}, '/project'));
});
test('bounded errors discard current data and private details', async () => {
  for (const [result, code] of [
    [
      await response(async () => {
        throw Error('SECRET');
      }),
      'READER_UNAVAILABLE',
    ],
    [await response(async () => fail('SOURCE_CHANGED')), 'SOURCE_CHANGED'],
    [await response(async () => report('out/initiative-' + 'x'.repeat(1000)), 512), 'LIMIT_EXCEEDED'],
  ] as const) {
    const r = decode(result.json, result.exit);
    assert.equal(r.issues[0].code, code);
    assert.ok(!result.json.includes('SECRET') && Buffer.byteLength(result.json) < 512);
    assert.equal(r.inputs.initiative.path, null);
  }
});

const initiative = 'out/initiative-demo';
const index = initiative + '/tickets/tickets.toml';
const config = {
  schemaVersion: 3,
  madOpenSpecVersion: cliVersion,
  bmad: {version: '7.2.1', initiative, manifest: '.agents/skills/bmod-method/bmod.toml'},
  openspec: {root: '.', version: '2.1.1', schema: 'spec-driven'},
};
function project(): Record<string, string> {
  return {
    [configPath]: JSON.stringify(config),
    [config.bmad.manifest]: '[bmod]\ncode="method"\nversion="7.2.1"',
    '_bmad/config.toml': '[core]\noutput_folder="out"\nactive_initiative="initiative-other"',
    'openspec/config.yaml': 'schema: spec-driven',
    [index]: '',
    'out/initiative-other/tickets/tickets.toml': '[[epic]]\nid=1',
  };
}
function inspect(files: Record<string, string>, edit?: (path: string) => void) {
  const seen = new Set<string>();
  const query: Query = async (_, path) => {
    assert.ok(!path.includes('initiative-other'));
    if (seen.has(path)) edit?.(path);
    seen.add(path);
    return Object.hasOwn(files, path) ? {identity: 'a', data: Buffer.from(files[path])} : null;
  };
  return selection(query, new Budget());
}
test('only stable absence or a verified empty selection can succeed', async () => {
  assert.deepEqual(await inspect(project()), report(initiative));
  assert.deepEqual(await inspect({'archive-v6/epics.md': 'old', [index]: '[[epic]]'}), report(null));
  const registry = '.mad-openspec/registry.json';
  await assert.rejects(inspect({[registry]: '{}'}), {code: 'INVALID_REGISTRY'});
  for (const key of [configPath, index, registry, '.mad-openspec/migration/pending.json']) {
    const files = project();
    await assert.rejects(
      inspect(files, (path) => {
        if (path === key) files[key] = (files[key] ?? '') + ' ';
      }),
      {code: 'SOURCE_CHANGED'},
    );
  }
  const absent: Record<string, string> = {};
  await assert.rejects(
    inspect(absent, (path) => {
      if (path === configPath) absent[path] = '{}';
    }),
    {code: 'SOURCE_CHANGED'},
  );
  const missing = project();
  delete missing[index];
  await assert.rejects(inspect(missing), {code: 'INVALID_BACKLOG'});
});
test('inspect only the qualified tuple and live metadata', async () => {
  const changes = [
    ['.mad-openspec/migration/pending.json', '{', 'MIGRATION_PENDING'],
    ['_bmad/_config/manifest.yaml', 'installation: { version: 6.0.0 }', 'BMAD6_UNSUPPORTED'],
    [
      '.mad-openspec/setup-state.json',
      '{"schemaVersion":1,"settings":{"bmadVersion":"7.2.1"},"steps":[{"id":"openspec","expected":"1.0"}]}',
      'SETUP_CONFLICT',
    ],
    ['.mad-openspec/registry.json', '{"schemaVersion":2,"stories":{}}', 'INVALID_REGISTRY'],
    ['_bmad/custom/ticketing-store-config.toml', '[tickets]\nstore="remote"', 'UNSUPPORTED_STORE'],
    [config.bmad.manifest, '[bmod]\ncode="method"\nversion="7.2.2"', 'INVALID_CONFIG'],
    ['openspec/config.yaml', 'schema: spec-driven\nstore: remote', 'UNSUPPORTED_SCHEMA'],
    ['openspec/schemas/spec-driven', '', 'UNSUPPORTED_SCHEMA'],
    [index, '[[epic]]\nid=1', 'INVALID_BACKLOG'],
    [index, 'broken', 'INVALID_BACKLOG'],
    [index, 'epic = {}', 'INVALID_BACKLOG'],
    [index, 'next_id = 9007199254740993', 'INVALID_BACKLOG'],
    [configPath, '{', 'INVALID_CONFIG'],
  ];
  for (const [path, value, code] of changes) await assert.rejects(inspect({...project(), [path]: value}), {code}, path);
  for (const [patch, code] of [
    [{madOpenSpecVersion: undefined}, 'VERSION_MISMATCH'],
    [{madOpenSpecVersion: 'unknown'}, 'VERSION_MISMATCH'],
    [{schemaVersion: 2}, 'INVALID_CONFIG'],
    [{bmad: {...config.bmad, initiative: '../initiative-a'}}, 'UNSAFE_PATH'],
    [{openspec: {...config.openspec, root: '/tmp'}}, 'UNSAFE_PATH'],
    [{openspec: {...config.openspec, version: '1.16.0'}}, 'UNSUPPORTED_SCHEMA'],
  ] as const)
    await assert.rejects(inspect({...project(), [configPath]: JSON.stringify({...config, ...patch})}), {code});
  const receipt = (version: string) => JSON.stringify({
    schemaVersion: 1,
    settings: {bmadVersion: '7.2.1', openspecRoot: '.'},
    steps: [{id: 'mad-openspec-skills', expected: version, actual: version}],
  });
  assert.deepEqual(await inspect({...project(), [setupStatePath]: receipt(cliVersion)}), report(initiative));
  for (const previousVersion of workflowUpgradeSources.slice(-2)) {
    const files = {...project(), [setupStatePath]: receipt(previousVersion)};
    await assert.rejects(inspect(files), {code: 'SETUP_CONFLICT'});
    await assert.rejects(
      inspect({...files, [configPath]: JSON.stringify({...config, madOpenSpecVersion: previousVersion})}),
      {code: 'VERSION_MISMATCH'},
    );
  }
});
test('reject ambiguous metadata and enforce work limits', () => {
  for (const [file, value] of [
    ['a.json', '{"id":1,"\\u0069d":2}'],
    ['a.yaml', 'a: &a 1\nb: *a'],
    ['a.yaml', 'a: !private abc'],
    ['a.yaml', 'schema: one\nschema: two'],
    ['a.toml', 'a=1\na=2'],
    ['a.json', '{"a":1e999}'],
  ])
    assert.throws(() => parse(file, Buffer.from(value), new Budget()), {code: 'INVALID_CONFIG'});
  assert.throws(() => parse('a.json', Buffer.from('{"a":'.repeat(33) + '1' + '}'.repeat(33)), new Budget()), {
    code: 'LIMIT_EXCEEDED',
  });
  for (const key of ['nodes', 'graph', 'bytes', 'entries'] as const) {
    const budget = new Budget();
    budget.charge(key, limits[key]);
    assert.throws(() => budget.charge(key, 1), {code: 'LIMIT_EXCEEDED'});
  }
});
test('reader transport rejects malformed frames, termination and cancellation', async (t) => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'transport-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const fake = join(dir, 'reader');
  for (const mode of ['truncated', 'oversize', 'unexpected', 'malformed', 'crash', 'cancel', 'timeout']) {
    const code = mode === 'timeout' ? 'LIMIT_EXCEEDED' : 'READER_UNAVAILABLE';
    const controller = new AbortController();
    const frame = Buffer.alloc(24);
    frame.writeUInt32BE(mode === 'oversize' ? 0xffffffff : 20);
    frame.writeUInt32BE(mode === 'unexpected' ? 2 : 1, 4);
    frame.writeUInt32BE(mode === 'malformed' ? 9 : 0, 8);
    frame[23] = 1;
    const action =
      mode === 'crash'
        ? 'process.exit(1)'
        : ['cancel', 'timeout'].includes(mode)
          ? 'setInterval(()=>{},1000)'
          : 'process.stdout.write(Buffer.from("' +
            frame.subarray(0, mode === 'truncated' ? 10 : 24).toString('hex') +
            '","hex"))';
    writeFileSync(fake, '#!' + process.execPath + '\n' + action + '\n', {mode: 0o755});
    if (mode === 'cancel') setTimeout(() => controller.abort(), 30);
    await assert.rejects(
      session(
        fake,
        dir,
        async () => assert.fail(),
        controller.signal,
        performance.now() + (mode === 'timeout' ? 40 : 2000),
      ),
      (e) => e instanceof Failure && e.code === code,
      mode,
    );
  }
});

test('one project deadline covers startup, verification and the final response', async (t) => {
  assert.equal(limits.milliseconds, 5000);
  let now = 100;
  t.mock.method(performance, 'now', () => now);
  const args = ['--root', '/project', '--json'];
  let calls = 0;
  const late = await run(
    args,
    async (_, deadline) => {
      calls++;
      assert.equal(deadline, 5000);
      now = deadline;
      return report(initiative);
    },
    0,
  );
  const expired = await run(
    args,
    async () => {
      calls++;
      return report(initiative);
    },
    0,
  );
  for (const result of [late, expired]) {
    assert.equal(result.exit, 1);
    assert.deepEqual(JSON.parse(result.json!), report(null, 'LIMIT_EXCEEDED'));
  }
  assert.equal(calls, 1);
  const next = await run(args, async (_, deadline) => {
    assert.equal(deadline, 10000);
    now = deadline - 1;
    return report(initiative);
  });
  assert.equal(next.exit, 0);
});

test('UTF-8 response limit includes the newline and exhaustion never publishes partial success', async () => {
  const name = 'out/initiative-' + 'é'.repeat(500);
  const bytes = Buffer.byteLength(JSON.stringify(report(name))) + 1;
  assert.equal((await response(async () => report(name), bytes)).exit, 0);
  const excess = await response(async () => report(name), bytes - 1);
  assert.equal(excess.exit, 1);
  assert.deepEqual(JSON.parse(excess.json), report(null, 'LIMIT_EXCEEDED'));
  for (const key of ['nodes', 'graph', 'entries', 'bytes'] as const) {
    const result = await response(async () => {
      const budget = new Budget();
      budget.charge(key, limits[key] - 1);
      budget.charge(key, 2);
      return report(name);
    });
    assert.equal(result.exit, 1);
    assert.deepEqual(JSON.parse(result.json), report(null, 'LIMIT_EXCEEDED'));
  }
});
