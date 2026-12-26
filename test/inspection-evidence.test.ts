import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {chmodSync, linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {session, type Query} from '../scripts/inspection/session.ts';
import {sources} from '../scripts/inspection/evidence.ts';
import {Budget, limits, response} from '../scripts/inspection/report.ts';
import {parse} from '../scripts/inspection/selection.ts';

const index = 'out/initiative-demo/tickets/tickets.toml';
const epic = 'out/initiative-demo/tickets/epic-demo';
const tickets = epic + '/tickets';
const plan = tickets + '/story-a-plan.md';

test(
  'the native ticket session stays bound to its first index and survives local errors',
  {skip: process.platform !== 'darwin'},
  async (t) => {
    const dir = mkdtempSync('/private/tmp/reader-tickets-');
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const exe = join(dir, 'reader');
    const root = join(dir, 'project');
    execFileSync('/usr/bin/clang', ['-Wall', '-Wextra', '-Werror', 'scripts/inspection/reader.c', '-o', exe]);
    mkdirSync(join(root, tickets), {recursive: true});
    writeFileSync(join(root, index), 'selected');
    writeFileSync(join(root, epic, 'epic-demo.md'), 'metadata');
    writeFileSync(join(root, tickets, 'tickets.toml'), 'entries');
    writeFileSync(join(root, plan), 'private', {mode: 0});
    writeFileSync(join(dir, 'external'), 'secret');
    symlinkSync(join(dir, 'external'), join(root, tickets, 'story-b.md'));
    const signal = new AbortController().signal;
    const start = (consume: (q: Query) => Promise<unknown>) => session(exe, root, consume, signal);
    for (const bad of [
      index.replace('demo', 'other'),
      epic + '/other.md',
      tickets + '/../tickets/foo.md',
      tickets + '/run.py',
      tickets + '/nested/a.md',
    ]) {
      await assert.rejects(
        start(async (q) => {
          await q('F', index);
          await q('F', bad);
        }),
        {code: 'UNSAFE_PATH'},
      );
    }
    await start(async (q) => {
      assert.equal((await q('F', index))?.data.toString(), 'selected');
      assert.ok(await q('L', epic));
      assert.ok(await q('L', tickets));
      if (process.getuid?.() !== 0) await assert.rejects(q('F', plan), {code: 'SOURCE_UNREADABLE'});
      await assert.rejects(q('F', tickets + '/story-b.md'), {code: 'UNSAFE_PATH'});
      assert.equal((await q('F', epic + '/epic-demo.md'))?.data.toString(), 'metadata');
      assert.equal((await q('F', tickets + '/tickets.toml'))?.data.toString(), 'entries');
      chmodSync(join(root, plan), 0o600);
      assert.equal((await q('F', plan))?.data.toString(), 'private');
    });
    await start(async (q) => {
      for (let i = 0; i < 1022; i++) await q('F', index);
    });
    const exhausted = await response(() =>
      session(
        exe,
        root,
        async (q) => {
          for (let i = 0; i < 1023; i++) await q('F', index);
          assert.fail('Expected the final frame to be reserved');
        },
        signal,
      ),
    );
    assert.equal(exhausted.exit, 1);
    const result = JSON.parse(exhausted.json);
    assert.deepEqual(result.stories, []);
    assert.equal(result.issues[0].code, 'LIMIT_EXCEEDED');
  },
);

test('verification detects identity, content, membership and absence changes', async () => {
  for (const [first, last, drift] of [
    ['a', 'b', true],
    ['', 'b', true],
    ['a', 'a', false],
    ['a\0b\0', 'b\0a\0', false],
    ['a\0', 'b\0', true],
  ]) {
    let count = 0;
    const obs = sources(
      async () => ({identity: 'i', data: Buffer.from(String(count++ ? last : first))}),
      async () => ({}),
    );
    const source = String(first).includes('\0') ? await obs.list(tickets) : await obs.file(plan);
    await obs.verify();
    assert.equal(source.error, drift ? 'SOURCE_CHANGED' : undefined);
  }
  let id = 0;
  const obs = sources(
    async () => (id++ ? {identity: 'a', data: Buffer.alloc(0)} : null),
    async () => ({}),
  );
  const absent = await obs.file(plan);
  await obs.verify();
  assert.equal(absent.error, 'SOURCE_CHANGED');
});

test('bounded Markdown front matter excludes bodies and rejects malformed or unsafe input', () => {
  const read = (text: string, budget = new Budget()) => parse(plan, Buffer.from(text), budget, 'INVALID_TICKET_SOURCE');
  assert.deepEqual(read('---\r\nticket: 1\r\n---\r\nstatus: done'), {ticket: 1});
  for (const body of [
    'id: 1',
    '---\nid: 1',
    '---\nid: 1\nid: 2\n---',
    '---\nid: 9007199254740993\n---',
    '---\na: &a 1\nb: *a\n---',
    '---\na: !custom 1\n---',
  ]) {
    assert.throws(() => read(body), {code: 'INVALID_TICKET_SOURCE'});
  }
  const budget = new Budget();
  budget.charge('nodes', limits.nodes);
  assert.throws(() => read('---\nid: 1\n---', budget), {code: 'LIMIT_EXCEEDED'});
});

test(
  'native change reads stay under the first OpenSpec root and reject unexpected roles',
  {skip: process.platform !== 'darwin'},
  async (t) => {
    const dir = mkdtempSync('/private/tmp/reader-changes-');
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const exe = join(dir, 'reader');
    execFileSync('/usr/bin/clang', ['-Wall', '-Wextra', '-Werror', 'scripts/inspection/reader.c', '-o', exe]);
    const root = join(dir, 'project');
    const signal = new AbortController().signal;
    for (const prefix of ['', 'nested/']) {
      const base = prefix + 'openspec/';
      const config = base + 'config.yaml';
      const changes = base + 'changes';
      const active = changes + '/story-1-2/';
      const archived = changes + '/archive/2026-01-03-story-1-2/';
      const marker = '.mad-openspec-link.json';
      for (const path of [active, archived]) {
        mkdirSync(join(root, path), {recursive: true});
        writeFileSync(join(root, path, marker), 'marker');
      }
      writeFileSync(join(root, config), 'schema: spec-driven');
      writeFileSync(join(root, active, 'tasks.md'), 'tasks');
      mkdirSync(join(root, base, 'specs/a/b'), {recursive: true});
      writeFileSync(join(root, base, 'specs/a/b/spec.md'), 'main');
      writeFileSync(join(root, archived, 'notes.txt'), 'notes');
      writeFileSync(join(root, archived, 'tasks.md'), 'done');
      symlinkSync(join(dir, 'outside'), join(root, archived, 'link'));
      writeFileSync(join(root, base, 'other'), 'external');
      linkSync(join(root, base, 'other'), join(root, archived, 'hard'));
      execFileSync('/usr/bin/mkfifo', [join(root, archived, 'pipe')]);
      symlinkSync(join(dir, 'outside'), join(root, active, '.openspec.yaml'));
      await session(
        exe,
        root,
        async (q) => {
          await q('F', config);
          assert.ok(await q('L', changes));
          assert.ok(await q('L', archived.slice(0, -1)));
          assert.equal((await q('F', archived + 'notes.txt'))?.data.toString(), 'notes');
          assert.equal((await q('F', archived + 'tasks.md'))?.data.toString(), 'done');
          assert.equal((await q('F', base + 'specs/a/b/spec.md'))?.data.toString(), 'main');
          for (const bad of ['link', 'hard', 'pipe', 'Tasks.md'])
            await assert.rejects(q('F', archived + bad), {code: 'UNSAFE_PATH'});
          assert.ok(await q('L', changes + '/archive'));
          for (const path of [active, archived]) assert.equal((await q('F', path + marker))?.data.toString(), 'marker');
          await assert.rejects(q('F', active + '.openspec.yaml'), {code: 'UNSAFE_PATH'});
          assert.equal((await q('F', active + 'tasks.md'))?.data.toString(), 'tasks');
        },
        signal,
      );
      for (const bad of [
        'other/' + active + 'tasks.md',
        active + '../tasks.md',
        active + 'Tasks.md',
        active + 'run.js',
        archived + '../tasks.md',
        base + 'specs/file',
        base + 'specs/UPPER/spec.md',
        base + 'specs/a/b/notes.md',
        'other/' + base + 'specs/a/b/spec.md',
        changes + '/story-01-2/tasks.md',
      ]) {
        await assert.rejects(
          session(
            exe,
            root,
            async (q) => {
              await q('F', config);
              await q('F', bad);
            },
            signal,
          ),
          {code: 'UNSAFE_PATH'},
        );
      }
    }
  },
);

test(
  'root replacement during a workflow session discards the result',
  {skip: process.platform !== 'darwin'},
  async (t) => {
    const dir = mkdtempSync('/private/tmp/reader-root-');
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const exe = join(dir, 'reader');
    const root = join(dir, 'project');
    mkdirSync(root);
    execFileSync('/usr/bin/clang', ['scripts/inspection/reader.c', '-o', exe]);
    const {renameSync} = await import('node:fs');
    await assert.rejects(
      session(
        exe,
        root,
        async (q) => {
          await q('F', 'openspec/config.yaml');
          await q('L', 'openspec/changes');
          renameSync(root, root + '-moved');
          mkdirSync(root);
        },
        new AbortController().signal,
      ),
      {code: 'SOURCE_CHANGED'},
    );
  },
);
