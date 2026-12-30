import type {Installers} from '../src/types.ts';
import type {TestContext} from 'node:test';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, realpath, rm, mkdir, writeFile, readFile, readdir, stat, symlink} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {openSkills, openSkillContent} from '../src/openspec-skills.ts';
import {runCli} from '../src/cli.ts';
import {makeProjectFixture, snapshot} from './helpers/project.ts';
import {copyPlanningInstallation} from './helpers/upgrade.ts';
import {withProjectLock} from '../src/state.ts';
const api = await import('../src/setup.ts');
async function fixture(t: TestContext) {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(), 'Mad setup пробел ')));
  t.after(() => rm(root, {recursive:true, force:true}));
  return root;
}
async function put(root: string, file: string, content='fixture\n') {
  await mkdir(path.dirname(path.join(root,file)), {recursive:true});
  await writeFile(path.join(root,file), content);
}
async function openFixture(root: string) {
  await put(root,'openspec/config.yaml','schema: spec-driven\n');
  await put(root,'.agents/skills/.openspec-target','codex\n');
  for (const name of openSkills) await put(root,`.agents/skills/${name}/SKILL.md`, await openSkillContent(name));
}
function installers({failOpen=false,emptyBmad=false}={}): Installers & {calls: string[]} {
  const calls: string[]=[];
  return {calls, bmad:async root=>{calls.push('bmad');if(!emptyBmad) await copyPlanningInstallation(root);},openspec:async(root)=>{calls.push('openspec');if(failOpen) throw new Error('installer failed');await openFixture(root);}};
}
async function setup(root: string, options: Parameters<typeof api.setupProject>[1]={}, deps: Parameters<typeof api.setupProject>[2]={}) {
  assert.equal(typeof api.setupProject,'function','setupProject must exist');
  return api.setupProject(root,options,deps);
}
test('setup dry-run is read-only and ignores backlog',async t=>{
  const root=await fixture(t);await put(root,'_bmad-output/initiative-demo/tickets/tickets.toml','invalid backlog');const before=await snapshot(root);const i=installers();
  const r=await setup(root,{dryRun:true},{installers:i});assert.equal(r.toolchain,'planned');assert.deepEqual(i.calls,[]);assert.deepEqual(await snapshot(root),before);assert.deepEqual(r.issues,[]);assert.equal(r.schemaVersion,1);assert.equal('integration' in r,false);
});
test('setup installs tools without connecting and repeats without permanent writes',async t=>{
  const root=await fixture(t),i=installers();const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'ready');assert.deepEqual(i.calls,['bmad','openspec']);
  const rule = await readFile(path.join(root,'.mad-openspec/bmad-planning.md'),'utf8');
  assert.match(rule,/in "English".*tickets in "English"/);
  for (const name of ['guide', 'prepare', 'apply', 'close']) {
    const file = 'skills/mad-openspec-'+name+'/SKILL.md';
    assert.equal(await readFile(path.join(root,'.agents',file),'utf8'),await readFile(new URL('../'+file,import.meta.url),'utf8'));
  }
  assert.equal((await readdir(path.join(root,'.mad-openspec'))).includes('config.json'),false);
  const before=await snapshot(root);const mtime=(await stat(path.join(root,'.mad-openspec/setup-state.json'))).mtimeMs;
  const repeat=await setup(root,{}, {installers:i});assert.equal(repeat.toolchain,'ready');assert.deepEqual(i.calls,['bmad','openspec']);assert.deepEqual(await snapshot(root),before);assert.equal((await stat(path.join(root,'.mad-openspec/setup-state.json'))).mtimeMs,mtime);
});
test('setup adds guide to an existing installation without changing other skills',async t=>{
  const root=await fixture(t),i=installers();assert.equal((await setup(root,{}, {installers:i})).toolchain,'ready');
  await rm(path.join(root,'.agents/skills/mad-openspec-guide'),{recursive:true});
  const before=await snapshot(root);i.calls.length=0;
  const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'ready');assert.deepEqual(i.calls,[]);
  assert.equal(await readFile(path.join(root,'.agents/skills/mad-openspec-guide/SKILL.md'),'utf8'),await readFile(new URL('../skills/mad-openspec-guide/SKILL.md',import.meta.url),'utf8'));
  const after=await snapshot(root);
  for(const [file,content]of Object.entries(before))if(file!=='.mad-openspec/setup-state.json')assert.equal(after[file],content,file);
});
test('setup skips existing BMAD and preserves custom settings',async t=>{
  const root=await fixture(t);
  const i=installers();
  const options = {userName:'Alice',communicationLanguage:'Russian',documentOutputLanguage:'Russian'};
  const initial = await setup(root,options,{installers:i});
  assert.equal(initial.toolchain,'ready',JSON.stringify(initial.issues));
  i.calls.length=0;
  const r=await setup(root,{}, {installers:i});
  assert.equal(r.toolchain,'ready');
  assert.deepEqual(i.calls,[]);
  assert.equal(r.steps[0].communicationLanguage,'Russian');
  assert.equal(r.steps[0].documentOutputLanguage,'Russian');
  const repeat = await setup(root,{dryRun:true},{installers:i});
  assert.match(api.formatSetup(repeat),/Conversation language: Russian, document language: Russian/);
  const before=await snapshot(root);const conflict=await setup(root,{userName:'Bob'}, {installers:i});assert.equal(conflict.toolchain,'blocked');assert.deepEqual(await snapshot(root),before);
});
test('planning setup preserves existing project output and checks the saved profile on repeat', async t => {
  const root = await fixture(t), i = installers();
  await put(root, '_bmad-output/planning-artifacts/prd.md', 'original PRD');
  await put(root, '.agents/skills/local-tool/SKILL.md', 'local skill');
  const result = await setup(root, {}, {installers:i});
  assert.equal(result.toolchain, 'ready');
  assert.equal(result.steps[0].profile, 'planning');
  assert.equal(await readFile(path.join(root, '_bmad-output/planning-artifacts/prd.md'), 'utf8'), 'original PRD');
  assert.equal(await readFile(path.join(root, '.agents/skills/local-tool/SKILL.md'), 'utf8'), 'local skill');
  const before = await snapshot(root);
  assert.equal((await setup(root, {bmadProfile:'full'}, {installers:i})).toolchain, 'blocked');
  assert.deepEqual(await snapshot(root), before);
  await rm(path.join(root,'.agents/skills/bmad-review/SKILL.md'));
  assert.equal((await setup(root, {}, {installers:i})).toolchain, 'blocked');
  assert.deepEqual(i.calls, ['bmad', 'openspec']);
});
test('setup preflight rejects partial or incompatible BMAD before installing anything',async t=>{
  for(const content of ['installation:\n  version: 7.0.0\n','installation:\n  version: 6.12.4\n']) {
    const root=await fixture(t);await put(root,'_bmad/_config/manifest.yaml',content);const before=await snapshot(root),i=installers();const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'blocked');assert.deepEqual(i.calls,[]);assert.deepEqual(await snapshot(root),before);
  }
});
test('setup rejects modified MadOpenSpec skills before any installers',async t=>{
  for(const name of ['mad-openspec-prepare','mad-openspec-guide']) {
    const root=await fixture(t);await put(root,`.agents/skills/${name}/SKILL.md`,'custom');const before=await snapshot(root),i=installers();const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'blocked');assert.deepEqual(i.calls,[]);assert.deepEqual(await snapshot(root),before);
  }
});
test('setup refuses external symlinks and project lock',async t=>{
  const root=await fixture(t),outside=await fixture(t),i=installers();await symlink(outside,path.join(root,'_bmad'));const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'blocked');assert.equal(r.issues[0].code,'UNSAFE_PATH');assert.deepEqual(i.calls,[]);
  const second=await fixture(t);await withProjectLock(second,async()=>{const locked=await setup(second,{}, {installers:i});assert.equal(locked.issues[0].code,'PROJECT_LOCKED');});
});
test('setup stops after failure and skips confirmed component on retry',async t=>{
  const root=await fixture(t),i=installers({failOpen:true});const failed=await setup(root,{}, {installers:i});assert.equal(failed.toolchain,'failed');assert.equal(failed.steps[0].result,'completed');assert.equal(failed.steps[1].result,'failed');assert.equal(failed.steps[2].result,'not-run');
  const retry=installers();assert.equal((await setup(root,{}, {installers:retry})).toolchain,'ready');assert.deepEqual(retry.calls,['openspec']);
});
test('setup verifies disk result even after successful installer exit',async t=>{
  const root=await fixture(t),i=installers({emptyBmad:true});const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'failed');assert.deepEqual(i.calls,['bmad']);assert.equal(r.steps[0].result,'failed');
});
test('setup preserves damaged connection metadata and registry before installers run',async t=>{
  const root=await fixture(t);
  await put(root,'.mad-openspec/config.json','invalid integration');
  await put(root,'.mad-openspec/registry.json','existing registry');
  const before=await snapshot(root);
  const i=installers();
  const result=await setup(root,{}, {installers:i});
  assert.equal(result.issues[0].code,'INVALID_CONFIG');
  assert.deepEqual(i.calls,[]);
  assert.deepEqual(await snapshot(root),before);
});
test('setup rejects stores and custom schemas before BMAD installation',async t=>{
  for(const config of ['store: other\n','schema: custom\n']) {const root=await fixture(t);await put(root,'openspec/config.yaml',config);const i=installers();const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'blocked');assert.deepEqual(i.calls,[]);}
});
test('setup preflight detects nested external skill symlinks before fresh installation',async t=>{
  const root=await fixture(t),outside=await fixture(t);await mkdir(path.join(root,'.agents/skills'),{recursive:true});await symlink(outside,path.join(root,'.agents/skills/bmad-help'));const i=installers();const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'blocked');assert.deepEqual(i.calls,[]);
});
test('setup configures missing OpenSpec skills while preserving existing files',async t=>{
  const root=await fixture(t);await openFixture(root);await rm(path.join(root,'.agents/skills/openspec-explore'),{recursive:true});await put(root,'openspec/config.yaml','schema: spec-driven\ncontext: preserve-me\n');const i=installers();const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'ready');assert.match(await readFile(path.join(root,'openspec/config.yaml'),'utf8'),/preserve-me/);assert.equal(await readFile(path.join(root,'.agents/skills/openspec-propose/SKILL.md'),'utf8'),await openSkillContent('openspec-propose'));
});
test('setup honors independent language flags and preserves existing custom configuration',async t=>{
  for (const [options,chat,docs] of [
    [{communicationLanguage:'Russian'},'Russian','English'],
    [{documentOutputLanguage:'German'},'English','German']
  ] as const) {
    const root=await fixture(t), i=installers();
    await copyPlanningInstallation(root);
    const custom='_bmad/custom/config.user.toml';
    await put(root,custom,'[core]\nproject_name = "Personal"\n');
    const before=await snapshot(root);
    const plan=await setup(root,{...options,dryRun:true},{installers:i});
    assert.deepEqual(i.calls,[]);
    assert.deepEqual(await snapshot(root),before);
    const result=await setup(root,options,{installers:i});
    assert.equal(result.toolchain,'ready',JSON.stringify(result.issues));
    assert.deepEqual(i.calls,['openspec']);
    for (const report of [plan,result]) {
      assert.equal(report.steps[0].communicationLanguage,chat);
      assert.equal(report.steps[0].documentOutputLanguage,docs);
      assert.ok(api.formatSetup(report).includes(`Conversation language: ${chat}, document language: ${docs}`));
    }
    const after=await snapshot(root);
    assert.equal(after[custom],before[custom]);
    assert.ok(after['.mad-openspec/bmad-planning.md'].includes(`in "${chat}". Write BMAD documents and tickets in "${docs}"`));
    await put(root,'_bmad/custom/config.toml','invalid TOML');
    assert.equal((await setup(root,{}, {installers:i})).toolchain,'blocked');
  }
});
test('setup records unknown partial installer output as requiring manual recovery',async t=>{
  const root=await fixture(t),i=installers();i.bmad=async()=>{await put(root,'_bmad/partial','unknown');throw new Error('interrupted');};assert.equal((await setup(root,{bmadProfile:'full'}, {installers:i})).toolchain,'failed');
  const retry=installers();const result=await setup(root,{}, {installers:retry});assert.equal(result.toolchain,'blocked');assert.equal(result.issues[0].code,'SETUP_RECOVERY_REQUIRED');assert.deepEqual(retry.calls,[]);
});
test('setup never overwrites orphan BMAD or OpenSpec skills during fresh install',async t=>{
  for(const name of ['bmad-help','openspec-propose']){const root=await fixture(t);await put(root,`.agents/skills/${name}/SKILL.md`,'custom orphan');const before=await snapshot(root),i=installers();const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'blocked');assert.deepEqual(i.calls,[]);assert.deepEqual(await snapshot(root),before);}
});
test('documented manual skill installation skips identical and refuses different files',async t=>{
  const root=await fixture(t);const {fileURLToPath}=await import('node:url');const {execute}=await import('../src/installers.ts');
  const docs=await readFile(new URL('../docs/usage.md',import.meta.url),'utf8');const script=/node --input-type=module - [^\n]+ <<'JS'\n([\s\S]+?)\nJS/.exec(docs)?.[1];assert.ok(script);
  const packageDir=fileURLToPath(new URL('../',import.meta.url));const args=['--input-type=module','-e',script,'-',packageDir];
  assert.equal((await execute(process.execPath,args,{cwd:root})).code,0);const before=await snapshot(root);assert.equal((await execute(process.execPath,args,{cwd:root})).code,0);assert.deepEqual(await snapshot(root),before);
  assert.equal(await readFile(path.join(root,'.agents/skills/mad-openspec-guide/SKILL.md'),'utf8'),await readFile(new URL('../skills/mad-openspec-guide/SKILL.md',import.meta.url),'utf8'));
  await put(root,'.agents/skills/mad-openspec-prepare/SKILL.md','custom');assert.equal((await execute(process.execPath,args,{cwd:root})).code,1);assert.equal(await readFile(path.join(root,'.agents/skills/mad-openspec-prepare/SKILL.md'),'utf8'),'custom');
});
test('setup refuses a different saved OpenSpec root before installing',async t=>{
  const root=await fixture(t),i=installers();assert.equal((await setup(root,{}, {installers:i})).toolchain,'ready');const before=await snapshot(root);
  const r=await setup(root,{openspecRoot:'other'}, {installers:i});assert.equal(r.toolchain,'blocked');assert.deepEqual(await snapshot(root),before);assert.deepEqual(i.calls,['bmad','openspec']);
});
test('setup detects a missing nested skill asset before installing other components',async t=>{
  const root=await fixture(t), i=installers();
  await copyPlanningInstallation(root);
  await rm(path.join(root,'.agents/skills/bmad-brainstorming/assets/brain-methods.csv'));
  const before=await snapshot(root);
  assert.equal((await setup(root,{}, {installers:i})).toolchain,'blocked');
  assert.deepEqual(i.calls,[]);
  assert.deepEqual(await snapshot(root),before);
});
test('setup stages OpenSpec installer so existing project instructions are untouched',async t=>{
  const root=await fixture(t),i=installers();await put(root,'AGENTS.md','custom instructions\n<!-- OPENSPEC:START -->\nlegacy\n<!-- OPENSPEC:END -->\n');const original=await readFile(path.join(root,'AGENTS.md'),'utf8');
  const base=i.openspec;i.openspec=async target=>{if(target===root)await put(root,'AGENTS.md','rewritten by upstream');await base(target);};
  const r=await setup(root,{}, {installers:i});assert.equal(r.toolchain,'ready');assert.equal(await readFile(path.join(root,'AGENTS.md'),'utf8'),original);
});

test('a failed BMAD 6 receipt blocks retries even without a manifest',async t=>{
  const root = await fixture(t), i = installers();
  await put(root,'.mad-openspec/setup-state.json', JSON.stringify({
    schemaVersion:1, settings:{bmadProfile:'planning'},
    steps:[{id:'bmad',expected:'6.12.4',actual:null,result:'failed'}]
  }));
  const before=await snapshot(root);
  for (const dryRun of [true,false]) {
    const report=await setup(root,{dryRun},{installers:i});
    assert.equal(report.issues[0].code,'BMAD6_UNSUPPORTED');
    assert.match(report.issues[0].message,/0\.5\.1/);
  }
  assert.deepEqual(i.calls,[]);
  assert.deepEqual(await snapshot(root),before);
});

test('reject an explicit legacy request before installation in empty and BMAD 7 projects',async t=>{
  const root = await fixture(t);
  for (const installed of [false,true]) {
    if (installed) await copyPlanningInstallation(root);
    const before=await snapshot(root);
    for (const flags of [[],['--dry-run'],['--json'],['--dry-run','--json']]) {
      let output='';
      const write=(text:string)=>{output+=text;};
      assert.equal(await runCli(['setup','--bmad-version','6.12.4',...flags],{cwd:root,stdout:write,stderr:write}),1);
      assert.match(output,/SETUP_CONFLICT/);
      assert.match(output,/7\.2\.1/);
      assert.match(output,/0\.5\.1/);
      if (flags.includes('--json')) assert.deepEqual(JSON.parse(output).steps,[]);
    }
    assert.deepEqual(await snapshot(root),before);
  }
});

test('BMAD 7 preview reports both pins and profiles without writes or installer calls', async t => {
  const root = await fixture(t), i = installers();
  await put(root,'_bmad-output/initiative-shop/tickets/tickets.toml','malformed');
  const before = await snapshot(root);
  for (const profile of [undefined,'full'] as const) {
    const report = await setup(root,{dryRun:true,bmadVersion:'7.2.1',bmadProfile:profile},{installers:i});
    assert.equal(report.toolchain,'planned');
    assert.equal(report.steps[0].profile,profile ?? 'planning');
    assert.deepEqual(report.steps[0].modules,{'core-tools':'7.2.1',method:'7.2.1'});
    assert.match(api.formatSetup(report),/bmad-method@7.2.1 core-tools@7.2.1 method@7.2.1/);
  }
  assert.deepEqual(i.calls,[]);
  assert.deepEqual(await snapshot(root),before);
});

test('BMAD 7 rechecks destinations after preflight and blocks incomplete or mixed installations', async t => {
  const root = await fixture(t), i = installers();
  const opts = {bmadVersion:'7.2.1'} as const;
  const other = await fixture(t);
  await symlink(other,path.join(root,'_bmad'));
  assert.equal((await setup(root,opts,{installers:i})).toolchain,'blocked');
  await rm(path.join(root,'_bmad'));
  const installersWithRace = {...i,prerequisite:async()=>put(root,'.agents/skills/bmod-method/bmod.toml','changed')};
  assert.equal((await setup(root,opts,{installers:installersWithRace})).toolchain,'blocked');
  await put(root,'_bmad/_config/manifest.yaml','installation: { version: 6.12.4 }');
  assert.match((await setup(root,opts,{installers:i})).issues[0].message,/Conflicting BMAD versions/);
  assert.deepEqual(i.calls,[]);
});

test('ordinary maintenance preserves a connected BMAD 6 backlog and active link', async t => {
  const {root,paths} = await makeProjectFixture(t);
  const adapter = (await import('./helpers/openspec.ts')).fakeOpenSpec(root);
  await put(root,'.mad-openspec/config.json',JSON.stringify({schemaVersion:2,bmad:{...paths,version:'6.12.4'}}));
  await put(root,'.mad-openspec/registry.json',JSON.stringify({stories:{'1.2':{phase:'active'}}}));
  await put(root,'openspec/changes/story-1-2/.mad-openspec-link.json','legacy marker');
  await openFixture(root);
  const before = await snapshot(root);
  for (const args of [['setup'], ['update'], ['status'], ['setup','--bmad-version','7.2.1']]) {
    let output = '';
    const code = await runCli([...args,'--json'], {cwd:root, openspec:adapter, stdout:s=>{output+=s;}});
    const report = JSON.parse(output);
    assert.equal(code,1,output);
    assert.equal(report.issues[0].code,'BMAD6_UNSUPPORTED');
    const after = await snapshot(root);
    for (const file of [paths.epics, paths.sprintStatus, paths.manifest, '.mad-openspec/config.json',
      '.mad-openspec/registry.json', 'openspec/changes/story-1-2/.mad-openspec-link.json'])
      assert.equal(after[file], before[file], file);
    assert.deepEqual(after,before);
  }
});
