import {checkFiles} from '../scripts/package-contents.ts';
import {asError} from '../src/errors.ts';
import {index, localMethod, nativeTickets} from './helpers/upgrade.ts';
import type {TestContext} from 'node:test';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile, writeFile, readdir, access, mkdir, symlink, copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {makeProjectFixture, snapshot} from './helpers/project.ts';
import {openSpecBin} from '../src/openspec.ts';

const exec = promisify(execFile);
const cli = fileURLToPath(new URL('../bin/mad-openspec.ts', import.meta.url));
async function run(root: string, bin: string, args: string[]) {
  try {return {code: 0, ...await exec(process.execPath, [bin, ...args], {cwd: root, encoding: 'utf8', env: {...process.env, OPENSPEC_TELEMETRY: '0'}, timeout: 30000})};}
  catch (caught) {
    const error = asError(caught);
    if (typeof error.code !== 'number') throw error;
    return {code: error.code, stdout: error.stdout ?? '', stderr: error.stderr ?? ''};
  }
}
async function success(root: string, bin: string, args: string[]) {
  const result = await run(root, bin, args);
  assert.equal(result.code, 0, `${JSON.stringify(args)}\n${result.stderr}\n${result.stdout}`);
  return result;
}
async function prepared(t: TestContext, {rootAlias = false, cliBin = cli, dependencyExample = false} = {}) {
  const f = await localMethod(t,false);
  await nativeTickets(f.root,dependencyExample);
  const original = {prd: await readFile(path.join(f.root, 'planning/prd.md'), 'utf8'), index: await readFile(path.join(f.root,index),'utf8')};
  await success(f.root, openSpecBin(), ['init', '--tools', 'none', '--language', 'ru', '--no-animation']);
  if (rootAlias) await symlink('.', path.join(f.root, 'root-alias'));
  await success(f.root, cliBin, ['connect','--openspec-root',rootAlias ? 'root-alias' : '.']);
  const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json',import.meta.url),'utf8'));
  input.story.source = index;
  await writeFile(path.join(f.root, 'input.json'),JSON.stringify(input));
  await success(f.root, cliBin, ['change', 'create', '--story', '1.2', '--input', 'input.json']);
  const changeDir = path.join(f.root, 'openspec/changes/story-1-2');
  await writeFile(path.join(changeDir, 'design.md'), '# Design\n\n## Context\n\nТестовый проект для проверки файлового workflow.\n\n## Decisions\n\nСквозной тест имитирует доработку артефактов агентом; реализация приложения находится за пределами этой fixture.\n');
  return {...f, changeDir, original};
}
async function finishTasks(f: {changeDir: string}) {
  const file = path.join(f.changeDir, 'tasks.md');
  await writeFile(file, (await readFile(file, 'utf8')).replaceAll('- [ ]', '- [x]'));
}

test('connect-create-refine-close-status', async t => {
  const f = await prepared(t);
  const preparedReport = JSON.parse((await success(f.root, cli, ['status', '--json'])).stdout);
  assert.equal(preparedReport.stories[1].workflowState, 'prepared');
  await finishTasks(f);
  const beforeStatus = await snapshot(f.root);
  const pending = JSON.parse((await success(f.root, cli, ['status', '--summary', '--json'])).stdout);
  assert.equal(pending.stories[1].workflowState, 'tasks-complete');
  assert.equal(pending.summary.counts.done, 0);
  assert.deepEqual(pending.summary.activeStoryIds, ['1.2']);
  const summary = await success(f.root, cli, ['status', '--summary']);
  assert.match(summary.stdout, /Epic 1 — Team/);
  assert.match(summary.stdout, /all tasks complete, awaiting closure/);
  assert.deepEqual(await snapshot(f.root), beforeStatus);
  await success(f.root, cli, ['change', 'close', 'story-1-2']);
  const registry = JSON.parse(await readFile(path.join(f.root, '.mad-openspec/registry.json'), 'utf8'));
  const link = registry.stories['1.2'];
  assert.equal(link.phase, 'closed');
  const main = await readFile(path.join(f.root, 'openspec/specs/invitations/spec.md'), 'utf8');
  assert.match(main, /### Requirement: Приглашение участника/);
  assert.match(main, /приглашение видно в списке/);
  assert.doesNotMatch(main, /^## ADDED Requirements/m);
  await assert.rejects(access(f.changeDir));
  const marker = JSON.parse(await readFile(path.join(f.root, link.archivePath, '.mad-openspec-link.json'), 'utf8'));
  assert.equal(marker.storyId, '1.2');
  assert.equal(await readFile(path.join(f.root, 'planning/prd.md'), 'utf8'), f.original.prd);
  assert.equal(await readFile(path.join(f.root, index), 'utf8'), f.original.index);
  const report = JSON.parse((await success(f.root, cli, ['status', '--json'])).stdout);
  assert.equal(report.stories[0].ticket.plan,null);
  assert.match(await readFile(path.join(f.root,report.stories[1].ticket.plan),'utf8'),/status: done/);
  assert.equal(report.stories[1].archivePath, link.archivePath);
  const epic = await success(f.root, cli, ['status', '--epic', '1', '--just-closed', '1.2']);
  assert.match(epic.stdout, /1 of 2 closed\n\n○ 1\.1 Create a team .*no plan — not started\n✓ 1\.2 Invite a member .*BMAD: done .* — just closed\n$/);
  assert.equal(report.stories[1].phase, 'closed');
  assert.equal(report.stories[1].workflowState, 'done');
  assert.equal(report.summary.counts.done, 1);
  assert.deepEqual(report.issues, []);
});
test('upgrade preserves a linked story through status, archive and BMAD completion', async t => {
  const f = await prepared(t);
  const configFile = path.join(f.root, '.mad-openspec/config.json');
  const config = JSON.parse(await readFile(configFile, 'utf8'));
  config.madOpenSpecVersion = '0.5.1';
  await writeFile(configFile, JSON.stringify(config));

  const before = await snapshot(f.root);
  const preview = JSON.parse((await success(f.root, cli, ['update', '--dry-run', '--json'])).stdout);
  assert.deepEqual(await snapshot(f.root), before);
  const updated = JSON.parse((await success(f.root, cli, ['update', '--json'])).stdout);
  assert.deepEqual(updated.files, preview.files);
  const after = await snapshot(f.root);
  for (const [file, text] of Object.entries(before)) {
    if (file !== '.mad-openspec/config.json') assert.equal(after[file], text, file);
  }
  assert.deepEqual(JSON.parse((await success(f.root, cli, ['update', '--json'])).stdout).files, []);
  const status = JSON.parse((await success(f.root, cli, ['status', '--json'])).stdout);
  assert.equal(status.stories.find((s: {storyId: string}) => s.storyId === '1.2').changeId, 'story-1-2');
  await finishTasks(f);
  await success(f.root, cli, ['change', 'close', 'story-1-2']);
  const closed = JSON.parse((await success(f.root, cli, ['status', '--json'])).stdout);
  assert.equal(closed.stories.find((s: {storyId: string}) => s.storyId === '1.2').workflowState, 'done');
  assert.deepEqual(closed.issues, []);
});

test('repeat-create-after-agent-refinement', async t => {
  const f = await prepared(t);
  await writeFile(path.join(f.changeDir, 'tasks.md'), '# Tasks\n\n- [ ] 1.1 Уточнённая агентом задача\n');
  const before = await snapshot(f.root);
  await success(f.root, cli, ['change', 'create', '--story', '1.2', '--input', 'input.json']);
  assert.deepEqual(await snapshot(f.root), before);
  assert.deepEqual((await readdir(path.join(f.root, 'openspec/changes'))).filter(name => name !== 'archive'), ['story-1-2']);
});
test('close-refuses-one-unfinished-task', async t => {
  const f = await prepared(t);
  await finishTasks(f);
  const file = path.join(f.changeDir, 'tasks.md');
  await writeFile(file, (await readFile(file, 'utf8')).replace('- [x]', '- [ ]'));
  const result = await run(f.root, cli, ['change', 'close', 'story-1-2']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /INCOMPLETE_TASKS/);
  await access(f.changeDir);
  const registry = JSON.parse(await readFile(path.join(f.root, '.mad-openspec/registry.json'), 'utf8'));
  assert.equal(registry.stories['1.2'].phase, 'active');
  assert.equal(await readFile(path.join(f.root, index), 'utf8'), f.original.index);
});
test('repeat-close-is-a-bytewise-no-op', async t => {
  const f = await prepared(t);
  await finishTasks(f);
  await success(f.root, cli, ['change', 'close', 'story-1-2']);
  const before = await snapshot(f.root);
  await success(f.root, cli, ['change', 'close', 'story-1-2']);
  assert.deepEqual(await snapshot(f.root), before);
});

test('root-alias-supports-create-close-and-status', async t => {
  const f = await prepared(t, {rootAlias: true});
  await finishTasks(f);
  await success(f.root, cli, ['change', 'close', 'story-1-2']);
  const report = JSON.parse((await success(f.root, cli, ['status', '--json'])).stdout);
  assert.equal(report.stories[1].phase, 'closed');
  assert.equal(report.stories[1].bmadStatus, 'done');
});

test('already-synced-delta-closes-without-rewriting-specs', async t => {
  const f = await prepared(t);
  await finishTasks(f);
  const main = path.join(f.root, 'openspec/specs/invitations/spec.md');
  await mkdir(path.dirname(main), {recursive: true});
  const delta = await readFile(path.join(f.changeDir, 'specs/invitations/spec.md'), 'utf8');
  await writeFile(main, delta.replace('# Spec Delta', '# Invitations').replace('## ADDED Requirements', '## Requirements'));
  const before = await readFile(main, 'utf8');
  await success(f.root, cli, ['change', 'close', 'story-1-2']);
  const registry = JSON.parse(await readFile(path.join(f.root, '.mad-openspec/registry.json'), 'utf8'));
  const link = registry.stories['1.2'];
  assert.equal(link.phase, 'closed');
  assert.equal(link.receipt.archive.specsUpdated, false);
  assert.deepEqual(link.receipt.archive.totals, {added: 0, modified: 0, removed: 0, renamed: 0});
  assert.equal(await readFile(main, 'utf8'), before);
  await success(f.root, cli, ['status', '--json']);
  const closed = await snapshot(f.root);
  await success(f.root, cli, ['change', 'close', 'story-1-2']);
  assert.deepEqual(await snapshot(f.root), closed);
});

test('close-rejects-main-spec-link-to-bmad-content', async t => {
  const f = await prepared(t);
  await finishTasks(f);
  const prd = path.join(f.root, 'planning/prd.md');
  await writeFile(prd, '# Invitations\n\n## Purpose\n\nThis capability documents the existing invitation behavior for members of a team.\n\n## Requirements\n\n### Requirement: Existing\nThe system SHALL keep existing behavior.\n\n#### Scenario: Existing\n- **WHEN** existing behavior runs\n- **THEN** it works\n');
  await mkdir(path.join(f.root, 'openspec/specs/invitations'), {recursive: true});
  await symlink('../../../planning/prd.md', path.join(f.root, 'openspec/specs/invitations/spec.md'));
  const before = await snapshot(f.root);
  const result = await run(f.root, cli, ['change', 'close', 'story-1-2']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /UNSAFE_PATH/);
  assert.deepEqual(await snapshot(f.root), before);
});

test('connect-rejects-custom-spec-driven-before-writing', async t => {
  const f = await localMethod(t);
  await nativeTickets(f.root);
  const override = path.join(f.root, 'openspec/schemas/spec-driven/schema.yaml');
  await mkdir(path.dirname(override), {recursive: true});
  await copyFile(path.join(path.dirname(openSpecBin()), '../schemas/spec-driven/schema.yaml'), override);
  await writeFile(override, (await readFile(override, 'utf8')).replace('name: spec-driven', 'name: spec-driven\n# A project override is not the pinned package contract.'));
  const before = await snapshot(f.root);
  const result = await run(f.root, cli, ['connect']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /UNSUPPORTED_SCHEMA/);
  assert.deepEqual(await snapshot(f.root), before);
});

test('packed CLI runs inside node_modules and includes runtime assets', async t => {
  const {root} = await makeProjectFixture(t, {prefix: 'Mad npm пакет '});
  const checkout = fileURLToPath(new URL('../', import.meta.url));
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const packed = await exec(npm, ['pack', '--json', '--pack-destination', root], {
    cwd: checkout, encoding: 'utf8', timeout: 30000,
    env: {...process.env, npm_config_cache: path.join(root, 'npm-cache')}
  });
  const [manifest]: {filename: string; files: {path: string}[]}[] = JSON.parse(packed.stdout);
  checkFiles(manifest.files.map(file=>file.path));
  assert.equal(manifest.files.some(file => /\.(?:ts|mjs)$/.test(file.path)), false);
  const installed = path.join(root, 'node_modules/mad-openspec');
  await mkdir(installed, {recursive: true});
  await exec('tar', ['-xzf', path.join(root, manifest.filename), '--strip-components=1', '-C', installed]);
  // Use pinned local dependencies; the test needs no registry or network access.
  await symlink(path.join(checkout, 'node_modules'), path.join(installed, 'node_modules'), 'dir');
  const bin = path.join(installed, 'dist/bin/mad-openspec.js');
  assert.equal((await success(root, bin, ['--version'])).stdout, JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version + '\n');
  const empty = path.join(root, 'empty');
  await mkdir(empty);
  assert.equal(JSON.parse((await success(empty, bin, ['setup', '--dry-run', '--json'])).stdout).toolchain, 'planned');
  assert.ok(manifest.files.some(file => file.path === 'docs/examples/story-dependencies/tickets.toml'));
  assert.ok(!manifest.files.some(file=>/^dist\/src\/migrat/.test(file.path)));
  const docs = await readFile(path.join(installed, 'docs/usage.md'), 'utf8');
  const script = /node --input-type=module - [^\n]+ <<'JS'\n([\s\S]+?)\nJS/.exec(docs)?.[1];
  assert.ok(script);
  await exec(process.execPath, ['--input-type=module', '-e', script, '-', installed], {cwd: empty});
  await access(path.join(empty, '.agents/skills/mad-openspec-prepare/SKILL.md'));
  const f = await prepared(t, {cliBin: bin});
  await finishTasks(f);
  await success(f.root, bin, ['change', 'close', 'story-1-2']);
  const report = JSON.parse((await success(f.root, bin, ['status', '--json'])).stdout);
  assert.equal(report.stories.find((story: {storyId: string}) => story.storyId === '1.2').phase, 'closed');
  assert.equal(JSON.parse((await success(f.root, bin, ['dependencies', 'extract', '--json'])).stdout).stories.length, 2);
  assert.equal(JSON.parse((await success(f.root, bin, ['change', 'check', '--story', '1.2', '--json'])).stdout).dependencyState, 'ready');
  for (const name of ['mad-openspec-apply', 'mad-openspec-prepare']) {
    const skill = await readFile(path.join(installed, 'skills', name, 'SKILL.md'), 'utf8');
    assert.match(skill, /change check --story/);
    assert.equal(await readFile(path.join(empty, '.agents/skills', name, 'SKILL.md'), 'utf8'), skill);
  }
  assert.equal(await readFile(path.join(empty, '.agents/skills/mad-openspec-guide/SKILL.md'), 'utf8'),
    await readFile(path.join(installed, 'skills/mad-openspec-guide/SKILL.md'), 'utf8'));
  assert.deepEqual((await readdir(path.join(installed, 'schemas'))).sort(), ['change-input.schema.json']);
});


test('real bins enforce current standalone dependencies and unblock after prerequisite close', async t => {
  const f = await prepared(t, {dependencyExample: true});
  const extract = JSON.parse((await success(f.root, cli, ['dependencies', 'extract', '--json'])).stdout);
  assert.deepEqual(extract.stories.map((s: {dependsOn: string[]}) => s.dependsOn), [[], ['1.1']]);
  const before = await snapshot(f.root);
  const blocked = await run(f.root, cli, ['change', 'check', '--story', '1.2', '--json']);
  assert.equal(blocked.code, 1); assert.equal(JSON.parse(blocked.stdout).dependencyState, 'blocked');
  assert.deepEqual(JSON.parse(blocked.stdout).blockedBy[0].chain, ['1.2', '1.1']);
  assert.deepEqual(await snapshot(f.root), before);
  const input = JSON.parse(await readFile(path.join(f.root, 'input.json'), 'utf8'));
  input.story.id = '1.1'; input.title = 'Показать здоровье во timed out боя'; input.capabilities[0].path = 'combat-health';
  await writeFile(path.join(f.root, 'prerequisite.json'), JSON.stringify(input));
  await success(f.root, cli, ['change', 'create', '--story', '1.1', '--input', 'prerequisite.json']);
  const prerequisite = {changeDir: path.join(f.root, 'openspec/changes/story-1-1')};
  await writeFile(path.join(prerequisite.changeDir, 'design.md'), await readFile(path.join(f.changeDir, 'design.md')));
  await finishTasks(prerequisite);
  assert.equal((await run(f.root, cli, ['change', 'check', '--story', '1.2', '--json'])).code, 1);
  await success(f.root, cli, ['change', 'close', 'story-1-1']);
  const ready = JSON.parse((await success(f.root, cli, ['change', 'check', '--story', '1.2', '--json'])).stdout);
  assert.equal(ready.dependencyState, 'ready'); assert.deepEqual(ready.blockedBy, []);
  const epics = path.join(f.root,index), original = await readFile(epics, 'utf8');
  await writeFile(epics, original.replace('after=[1]', 'after=[99]'));
  const invalid = await run(f.root, cli, ['change', 'check', '--story', '1.2', '--json']);
  assert.equal(invalid.code,1);
  assert.notEqual(JSON.parse(invalid.stdout).dependencyState,'ready');
  await writeFile(epics, original);
  assert.equal(JSON.parse((await success(f.root, cli, ['change', 'check', '--story', '1.2', '--json'])).stdout).dependencyState, 'ready');
});
