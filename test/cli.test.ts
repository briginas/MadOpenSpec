import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, unlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {stripVTControlCharacters} from 'node:util';
import {fixture,initiative,put,ticket,tree} from './helpers/bmad7.ts';
import {makeProjectFixture, snapshot} from './helpers/project.ts';
const mod = await import('../src/cli.ts');
async function invoke(argv: string[], cwd: string, openspec?: import('../src/types.ts').OpenSpec, stdoutIsTTY = false) {
  let stdout = '', stderr = '';
  assert.equal(typeof mod.runCli, 'function');
  const code = await mod.runCli(argv, {cwd, openspec, stdoutIsTTY, stdout: text => {stdout += text;}, stderr: text => {stderr += text;}});
  return {stdout, stderr, code};
}
test('cli-help-without-project', async t => {
  const {root} = await makeProjectFixture(t);
  const help = await invoke(['--help'], root);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /change create/);
  assert.match(help.stdout, /The CLI always uses English/);
  assert.equal(help.stderr, '');
  const version = await invoke(['--version'], root);
  assert.equal(version.code, 0);
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(version.stdout, `${manifest.version}\n`);
});
test('cli-invalid-arguments-exit-two', async t => {
  const {root} = await makeProjectFixture(t);
  for (const argv of [[], ['unknown'], ['status', '--bogus'], ['change', 'create', '--story', '1.2'], ['change', 'close'], ['change', 'close', 'story-1-2', 'extra'], ['init'], ['status', '--json', '--json']]) {
    const result = await invoke(argv, root);
    assert.equal(result.code, 2, JSON.stringify(argv));
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /INVALID_ARGUMENTS/);
    if (argv[0] === 'unknown') assert.match(result.stderr, /Unknown command.*--help/);
  }
});
async function readyChangeFixture(t: Parameters<typeof fixture>[0]) {
  const {root,openspec:adapter} = await fixture(t);
  await tree(root,[ticket('1.1'),ticket('1.2')]);
  const index = initiative+'/tickets/epic-1/tickets/tickets.toml';
  const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json',import.meta.url),'utf8'));
  input.story.source = index;
  await put(root,'input.json',JSON.stringify(input));
  assert.equal((await invoke(['connect'],root,adapter)).code,0);
  assert.equal((await invoke(['change','create','--story','1.2','--input','input.json'],root,adapter)).code,0);
  const changeDir = path.join(root,'openspec/changes/story-1-2');
  const tasks = path.join(changeDir,'tasks.md');
  await writeFile(tasks,(await readFile(tasks,'utf8')).replaceAll('[ ]','[x]'));
  return {root,adapter,changeDir,index};
}

test('compact status lists open stories and counts unstarted stories', async t => {
  const {root, adapter} = await readyChangeFixture(t);
  const json = await invoke(['status', '--json'], root, adapter);
  const text = await invoke(['status'], root, adapter);
  assert.equal(json.code, 0);
  const report = JSON.parse(json.stdout);
  assert.equal(text.code, json.code);
  assert.match(text.stdout, /Stories: 2.*Not started: 1/);
  assert.ok(!text.stdout.includes(report.stories[0].title));
  assert.ok(text.stdout.includes(report.stories[1].title));
  assert.ok(text.stdout.includes(report.stories[1].changeId));
  assert.match(text.stdout, /6\/6/);
});
test('story progress follows current OpenSpec order and checkboxes', async t => {
  const {root, changeDir} = await readyChangeFixture(t);
  const args = ['change', 'progress', '--story', '1.2'];
  const file = path.join(changeDir, 'tasks.md');
  const checklist = '- [ ] 1.1 First\n- [x] 1.2 Проверить данные\n- [ ] 1.3 Third\n';
  await writeFile(file, checklist);
  const partial = await invoke(args, root);
  assert.deepEqual(partial, {
    code: 0, stderr: '',
    stdout: 'Story 1.2 progress · 1 of 3 complete\n\n→ 1.1 First\n✓ 1.2 Проверить данные\n○ 1.3 Third\n'
  });
  assert.deepEqual(await invoke(args, root), partial);
  await writeFile(file, checklist.replaceAll('[ ]', '[x]'));
  assert.deepEqual(await invoke(args, root), {
    code: 0, stderr: '',
    stdout: 'Story 1.2 progress · 3 of 3 complete\n\n✓ 1.1 First\n✓ 1.2 Проверить данные\n✓ 1.3 Third\n'
  });
});
test('epic checklist validates selection, closure and availability', async t => {
  const {root,index,adapter} = await readyChangeFixture(t);
  const status = (...flags: string[]) => invoke(['status', ...flags], root, adapter);
  assert.equal((await status('--epic','1','--just-closed','1.2')).code,1);
  assert.match((await status('--epic','1')).stdout,/0 of 2 closed/);
  for (const flags of [['--epic', '0'], ['--epic', '1', '--json'], ['--epic', '1', '--summary'], ['--just-closed', '1.2'], ['--epic', '1', '--just-closed', '2.1']]) {
    assert.equal((await status(...flags)).code, 2);
  }
  const absent = await status('--epic', '3');
  assert.equal(absent.code, 1);
  assert.match(absent.stderr, /EPIC_NOT_FOUND/);
  await unlink(path.join(root,index));
  const unavailable = await status('--epic', '1');
  assert.equal(unavailable.code, 1);
  assert.equal(unavailable.stdout, '');
  assert.ok(unavailable.stderr);
});
test('story progress prints diagnostics without a checklist when unavailable', async t => {
  const {root, adapter, changeDir} = await readyChangeFixture(t);
  const progress = (story: string) => invoke(['change', 'progress', '--story', story], root, adapter);
  await writeFile(path.join(changeDir, 'tasks.md'), '# Tasks\n');
  const empty = await progress('1.2');
  assert.equal(empty.code, 1);
  assert.equal(empty.stdout, '');
  assert.match(empty.stderr, /EMPTY_TASKS/);
  const missing = await progress('1.1');
  assert.equal(missing.code, 1);
  assert.equal(missing.stdout, '');
  assert.match(missing.stderr, /UNLINKED_STORY/);
  assert.equal((await progress('bad')).code, 2);
});
test('compact and summary views color only terminal labels', async t => {
  const {root,changeDir,adapter} = await readyChangeFixture(t);
  await writeFile(path.join(changeDir, 'tasks.md'), Array.from({length: 7}, (_, i) => `- [ ] 1.${i + 1} Task`).join('\n'));
  const {NO_COLOR, TERM} = process.env;
  t.after(() => {
    if (NO_COLOR === undefined) delete process.env.NO_COLOR; else process.env.NO_COLOR = NO_COLOR;
    if (TERM === undefined) delete process.env.TERM; else process.env.TERM = TERM;
  });
  process.env.TERM = 'xterm';
  for (const flags of [[], ['--summary']]) {
    delete process.env.NO_COLOR;
    const args = ['status', ...flags];
    const plain = await invoke(args, root, adapter);
    const tty = await invoke(args, root, adapter, true);
    assert.equal(plain.code, 0);
    assert.match(plain.stdout, /Prepared: 1 · Not started: 1/);
    assert.match(plain.stdout, /prepared · story-1-2 · tasks 0\/7 · no direct dependencies/);
    assert.equal(plain.stdout.includes('Title 1.1'), flags.includes('--summary'));
    assert.equal(stripVTControlCharacters(tty.stdout), plain.stdout);
    assert.match(tty.stdout, /\x1b\[34mprepared\x1b\[39m/);
    const json = await invoke([...args, '--json'], root, adapter, true);
    assert.equal(JSON.parse(json.stdout).stories.length, 2);
    assert.equal(json.stdout, (await invoke([...args, '--json'], root, adapter)).stdout);
    process.env.NO_COLOR = '1';
    assert.equal((await invoke(args, root, adapter, true)).stdout, plain.stdout);
  }
});
test('json-stdout-is-clean', async t => {
  const {root, adapter} = await readyChangeFixture(t);
  adapter.tasks = async () => {throw Object.assign(new Error('native diagnostic'), {code: 'OPENSPEC_FAILED'});};
  const result = await invoke(['status', '--json'], root, adapter);
  assert.equal(result.code, 1);
  assert.equal(JSON.parse(result.stdout).schemaVersion, 1);
  assert.equal(JSON.parse(result.stdout).stories[1].tasks, null);
  await writeFile(path.join(root, '.mad-openspec/config.json'), '{bad');
  const corrupt = await invoke(['status', '--json'], root, adapter);
  assert.equal(corrupt.code, 1);
  assert.equal(JSON.parse(corrupt.stdout).issues[0].code, 'INVALID_CONFIG');
});
test('setup CLI supports dry-run JSON without integration and rejects invalid arguments',async t=>{
  const {mkdtemp,realpath,rm,readdir}=await import('node:fs/promises');const os=await import('node:os');
  const root=await realpath(await mkdtemp(path.join(os.tmpdir(),'mad-cli-setup-')));t.after(()=>rm(root,{recursive:true,force:true}));
  for (const [args, version, profile] of [
    [[], '7.2.1', 'planning'],
    [['--bmad-profile','full'], '7.2.1', 'full'],
    [['--bmad-version','7.2.1'], '7.2.1', 'planning'],
  ] as const) {
    const result = await invoke(['setup','--dry-run','--json',...args],root);
    assert.equal(result.code,0,result.stdout);
    const report = JSON.parse(result.stdout);
    assert.equal(report.toolchain,'planned');
    assert.equal(report.steps[0].expected,version);
    assert.equal(report.steps[0].profile,profile);
    assert.equal(report.steps[0].communicationLanguage,'English');
    assert.equal(report.steps[0].documentOutputLanguage,'English');
    assert.ok(report.steps.slice(1).every((step: object) => !('communicationLanguage' in step) && !('documentOutputLanguage' in step)));
  }
  const preview = await invoke(['setup','--dry-run'],root);
  assert.equal(preview.code,0,preview.stdout);
  assert.match(preview.stdout,/Conversation language: English, document language: English/);
  const mixed = await invoke(['setup','--dry-run','--communication-language','Russian'],root);
  assert.match(mixed.stdout,/Conversation language: Russian, document language: English/);
  const docs = await invoke(['setup','--dry-run','--json','--document-output-language','German'],root);
  const bmad = JSON.parse(docs.stdout).steps[0];
  assert.equal(bmad.communicationLanguage,'English');
  assert.equal(bmad.documentOutputLanguage,'German');
  assert.match(preview.stdout,/bmad-method@7\.2\.1 core-tools@7\.2\.1 method@7\.2\.1 \[planning\]/);
  assert.deepEqual(await readdir(root),[]);
  for(const argv of [['setup','--bad','--json'],['setup','--bmad-version','7','--json'],['setup','--bmad-profile','unknown','--json'],['setup','--user-name',''],['setup','--dry-run','--dry-run']])assert.equal((await invoke(argv,root)).code,2);
  await writeFile(path.join(root,'file'),'x');
  assert.match((await invoke(['setup','--help'],root)).stdout,/--bmad-version/);
});
test('retired options fail during argument parsing, including with otherwise valid arguments',async t=>{
  const f = await fixture(t);
  await tree(f.root);
  const {root,openspec} = f;
  const help = (await invoke(['--help'],root)).stdout;
  const check = async (command:string[],flag:string,valid:string[])=>{
    assert.ok(!help.includes(flag));
    assert.equal((await invoke([...command,'--help'],root,openspec)).stdout,help);
    const before = await snapshot(root);
    for (const args of [[flag,'legacy.md'],[...valid,flag,'legacy.md'],[flag+'=legacy.md',...valid],[flag,'legacy.md','--help']]) {
      const result = await invoke([...command,...args],root,openspec);
      assert.equal(result.code,2,result.stdout+result.stderr);
      assert.match(result.stderr,/INVALID_ARGUMENTS/);
      assert.ok(result.stderr.includes(flag));
      assert.deepEqual(await snapshot(root),before);
    }
  };
  for (const flag of ['--epics','--sprint-status','--bmad-manifest']) {
    await check(['connect'],flag,['--initiative',initiative,'--openspec-root','.']);
  }
  assert.equal(openspec.calls.length,0);
  assert.equal((await invoke(['connect'],root,openspec)).code,0);
  await put(root,'input.json',await readFile(new URL('./fixtures/change-input.json',import.meta.url),'utf8'));
  await check(['change','create'],'--story-file',['--story','1.2','--input','input.json']);
  assert.equal(openspec.calls.some(([name])=>name==='create'),false);
});

test('connect operational errors produce one JSON report',async t=>{
  const {root,openspec}=await fixture(t);
  const result=await invoke(['connect','--json'],root,openspec);
  assert.equal(result.code,1);
  assert.equal(JSON.parse(result.stdout).issues[0].code,'BACKLOG_NOT_FOUND');
  assert.equal(result.stderr,'');
});

test('dependency CLI contracts, local results, source refresh, readonly and JSON errors', async t => {
  const {root,openspec:adapter} = await fixture(t);
  await tree(root);
  assert.equal((await invoke(['connect'],root,adapter)).code,0);
  const before = await snapshot(root);
  const extracted = await invoke(['dependencies', 'extract', '--json'], root);
  assert.equal(extracted.code, 0); assert.equal(extracted.stderr, '');
  assert.deepEqual(JSON.parse(extracted.stdout).stories.map((s: {dependsOn: string[]}) => s.dependsOn), [[], ['1.1']]);
  const check = await invoke(['change', 'check', '--story', '1.2', '--json'], root);
  assert.equal(check.code, 1); assert.equal(check.stderr, '');
  const report = JSON.parse(check.stdout); assert.equal(report.dependencyState, 'blocked');
  assert.deepEqual(report.blockedBy[0].chain, ['1.2', '1.1']); assert.equal(report.blockedBy[0].bmadStatus, 'planned');
  const text = await invoke(['change', 'check', '--story', '1.2'], root);
  assert.match(text.stdout, /Story 1.2 is blocked. First complete story 1.1/); assert.match(text.stdout, /Title 1.1/);
  const status = await invoke(['status', '--json'], root, adapter);
  assert.equal(status.code, 0); assert.deepEqual(JSON.parse(status.stdout).stories[1].blockedBy, report.blockedBy);
  assert.deepEqual(JSON.parse(status.stdout).stories[1].issues, []);
  assert.deepEqual(await snapshot(root), before);
  await tree(root,[ticket('1.1'),ticket('1.2','',['9.1'])]);
  const invalid = await invoke(['status','--json'],root,adapter);
  assert.equal(invalid.code,1);
  assert.deepEqual(JSON.parse(invalid.stdout).stories.map((row:{dependencyState:string})=>row.dependencyState),['ready','invalid']);
  assert.equal((await invoke(['change','check','--story','1.1','--json'],root)).code,0);
  const help = (await invoke(['--help'], root)).stdout;
  assert.match(help, /dependencies extract/); assert.match(help, /change check/); assert.doesNotMatch(help, /dependencies (set|register|import)/);
  for (const args of [['dependencies', 'extract', '--bogus', '--json'], ['dependencies', 'extract', '--json', '--json'], ['change', 'check', '--json'], ['change', 'check', '--story', 'bad', '--json'], ['change', 'check', '--story', '1.2', '--input', 'graph.json', '--json']]) {
    const result = await invoke(args, root); assert.equal(result.code, 2); assert.equal(result.stderr, ''); assert.equal(JSON.parse(result.stdout).issues[0].code, 'INVALID_ARGUMENTS');
  }
  await tree(root);
  await put(root,'.mad-openspec/registry.json','{bad');
  assert.equal((await invoke(['dependencies','extract','--json'],root)).code,0);
  assert.equal(JSON.parse((await invoke(['change','check','--story','1.2','--json'],root)).stdout).dependencyState,'unknown');
  await writeFile(path.join(root, '.mad-openspec/config.json'), '{bad');
  for (const args of [['dependencies', 'extract', '--json'], ['change', 'check', '--story', '1.2', '--json']]) {
    const result = await invoke(args, root); assert.equal(result.code, 1); assert.equal(result.stderr, ''); assert.equal(JSON.parse(result.stdout).issues[0].code, 'INVALID_CONFIG');
  }
});
