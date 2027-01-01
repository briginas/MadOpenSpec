import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile, stat, rename, mkdir} from 'node:fs/promises';
import {snapshot} from './helpers/project.ts';
import {invoke, put} from './helpers/bmad7.ts';
import {config, frozen, index, localMethod, migrated, nativeTickets, receipt, registry} from './helpers/upgrade.ts';
import {cliVersion, workflowUpgradeSources} from '../src/version.ts';
import {openSkillContent, openSkills} from '../src/openspec-skills.ts';

// Exact managed files from the 0.6.0 package, independent of the checkout's installed skills.
const previousSkills: Record<string,string> = JSON.parse(await readFile(new URL('./fixtures/skills-0.6.0.json',import.meta.url),'utf8'));
// The four packaged files are byte-identical in v0.7.1 and v0.8.0.
const cardSkills: Record<string,string> = JSON.parse(await readFile(new URL('./fixtures/skills-0.7.1.json',import.meta.url),'utf8'));
// v0.9.0 and v1.0.0 shipped the same four skills before numbered choices.
const chatSkills: Record<string,string> = JSON.parse(await readFile(new URL('./fixtures/skills-0.9.0.json',import.meta.url),'utf8'));
const releasedSkills: Record<string, Record<string, string>> = {
  '0.6.0': previousSkills,
  '0.7.1': cardSkills,
  '0.8.0': cardSkills,
  '0.9.0': chatSkills,
  '1.0.0': chatSkills,
};
async function installPreviousSkills(root: string, skills = previousSkills) {
  for (const [file, text] of Object.entries(skills)) await put(root,'.agents/'+file,text);
}
async function checkUpdatedSkills(root: string, preview: string[], skills = previousSkills) {
  assert.equal(Object.keys(skills).length, 4);
  for (const file of Object.keys(skills)) {
    assert.ok(preview.includes('.agents/'+file),file);
    assert.equal(await readFile(path.join(root,'.agents',file),'utf8'),await readFile(new URL('../'+file,import.meta.url),'utf8'));
  }
}

const check = ['change','check','--story','1.2','--json'];
const tasks = 'openspec/changes/story-1-2/tasks.md';
const marker = 'openspec/changes/story-1-2/.mad-openspec-link.json';
async function files(root:string) {
  const data = await snapshot(root);
  return Object.fromEntries(await Promise.all(Object.entries(data).map(async ([name,text])=>
    [name,[text,(await stat(path.join(root,name),{bigint:true})).mtimeNs]] as const)));
}

for (const version of workflowUpgradeSources) for (const setup of [true,false]) {
  test('preserve migrated '+version+' links with setup='+setup,async t=>{
    const f = await migrated(t,version,setup);
    const skills = releasedSkills[version];
    if (skills) await installPreviousSkills(f.root, skills);
    const before = await files(f.root);
    const preview = await invoke(f,'update','--dry-run','--json');
    assert.equal(preview.code,0,preview.out);
    assert.deepEqual(await files(f.root),before);
    const update = await invoke(f,'update','--json');
    assert.equal(update.code,0,update.out);
    assert.equal(update.json.previousVersion,version);
    assert.deepEqual(update.json.files,preview.json.files);
    const after = await files(f.root);
    if (skills) await checkUpdatedSkills(f.root,preview.json.files,skills);
    for (const name of Object.keys(before)) {
      if (skills && name.startsWith('.agents/') && Object.hasOwn(skills,name.slice('.agents/'.length))) continue;
      if (name !== config && name !== receipt) assert.deepEqual(after[name],before[name],name);
      else assert.deepEqual(JSON.parse(after[name][0]),JSON.parse(before[name][0].replaceAll(version,cliVersion)));
    }
    assert.deepEqual((await invoke(f,'update','--json')).json.files,[]);
    assert.deepEqual(await files(f.root),after);
    await put(f.root,'openspec/specs/teams/spec.md','Later revision');
    const status = await invoke(f,'status','--json');
    assert.equal(status.code,0,status.out);
    assert.deepEqual(status.json.stories.map((s:{phase:string;tasks:{completed:number}})=>[s.phase,s.tasks.completed]),[['closed',6],['active',1]]);
    assert.equal((await invoke(f,...check)).json.dependencyState,'ready');
    assert.match((await invoke(f,'change','progress','--story','1.2')).out,/1 of 6 complete/);
    const stable = await files(f.root);
    assert.equal((await invoke(f,'change','close','story-1-1')).code,0);
    assert.deepEqual(await files(f.root),stable);
    await put(f.root,tasks,frozen[tasks].replaceAll('[ ]','[x]'));
    for (let i=0;i<2;i++) {
      const closed = await invoke(f,'change','close','story-1-2');
      assert.equal(closed.code,0,closed.err);
    }
    assert.equal(f.openspec.calls.filter(([name])=>name==='archive').length,1);
    const final = await snapshot(f.root);
    assert.match(final[path.join(path.dirname(index),'story-item-2-plan.md')],/status: done\n---\nKeep this note/);
    assert.deepEqual(JSON.parse(final[registry]).stories['1.1'],JSON.parse(frozen[registry]).stories['1.1']);
  });
}

// Captured from v0.8.1:skills/mad-openspec-apply/SKILL.md before the repair workflow.
const originalApply = await readFile(new URL('./fixtures/apply-0.8.1.md',import.meta.url),'utf8');
const applyPath = '.agents/skills/mad-openspec-apply/SKILL.md';

test('update recognizes the released 0.8.1 apply skill', async t => {
  const f = await migrated(t,'0.8.1',false);
  const target = await readFile(new URL('../skills/mad-openspec-apply/SKILL.md',import.meta.url),'utf8');
  assert.notEqual(originalApply,target);
  await put(f.root,applyPath,originalApply);
  const before = await files(f.root);
  const preview = await invoke(f,'update','--dry-run','--json');
  assert.equal(preview.code,0,preview.out);
  assert.ok(preview.json.files.includes(applyPath));
  assert.deepEqual(await files(f.root),before);
  const update = await invoke(f,'update','--json');
  assert.equal(update.code,0,update.out);
  assert.deepEqual(update.json.files,preview.json.files);
  const after = await files(f.root);
  assert.equal(after[applyPath][0],target);
  for (const file of [registry,marker,tasks,index]) assert.deepEqual(after[file],before[file]);
  const repeat = await invoke(f,'update','--json');
  assert.equal(repeat.code,0,repeat.out);
  assert.deepEqual(repeat.json.files,[]);
  assert.deepEqual(await files(f.root),after);
});

test('preview and update preserve local edits to the 0.8.1 apply skill', async t => {
  const f = await migrated(t,'0.8.1',true);
  await put(f.root,applyPath,originalApply+'\nLocal instructions.\n');
  const before = await files(f.root);
  for (const flags of [['--dry-run'],[]]) {
    const result = await invoke(f,'update','--json',...flags);
    assert.equal(result.code,1,result.out);
    assert.equal(result.json.issues[0].code,'UPDATE_CONFLICT');
    assert.equal(result.json.issues[0].path,applyPath);
    assert.deepEqual(await files(f.root),before);
  }
});

test('reject unsupported pins and local edits before writing',async t=>{
  const f = await migrated(t,'0.5.1',false);
  for (const version of ['0.4.0','9.0.0',undefined]) {
    await put(f.root,config,JSON.stringify({...JSON.parse(frozen[config]),madOpenSpecVersion:version}));
    const before = await files(f.root);
    for (const args of [['update','--dry-run','--json'],['update','--json'],['status','--json'],check]) {
      const r = await invoke(f,...args);
      assert.equal(r.code,1,r.out);
      assert.equal(r.json.issues[0].code,'VERSION_MISMATCH');
      assert.doesNotMatch(r.json.issues[0].message,/mad-openspec update/);
      assert.match(r.json.issues[0].message,version ? /Run CLI version/ : /Restore the project version/);
    }
    assert.deepEqual(await files(f.root),before);
  }
  await put(f.root,config,frozen[config]);
  const skill = '.agents/skills/mad-openspec-close/SKILL.md';
  await put(f.root,skill,'local edit');
  const before = await files(f.root);
  for (const flags of [['--dry-run'],[]]) {
    const r = await invoke(f,'update','--json',...flags);
    assert.equal(r.json.issues[0].code,'UPDATE_CONFLICT',r.out);
    assert.equal(r.json.issues[0].path,skill);
    assert.deepEqual(await files(f.root),before);
  }
});

test('reject individual substitutions and missing ownership records',async t=>{
  const f = await migrated(t,cliVersion,false);
  await put(f.root,tasks,frozen[tasks].replaceAll('[ ]','[x]'));
  const current = await snapshot(f.root);
  const links = JSON.parse(current[registry]).stories;
  const cfg = JSON.parse(current[config]);
  delete cfg.migration.links['1.2'];
  links['1.1'].receipt = null;
  for (const [name,text,id] of [
    [config,JSON.stringify(cfg),'1.2'],
    [marker,current[marker].replace('planning/epics.md',index),'1.2'],
    [index,current[index].replace('1-1-create-team','1-2-invite-member'),'1.2'],
    [registry,JSON.stringify({schemaVersion:1,stories:links}),'1.1'],
    [registry,current[registry].replace(links['1.2'].original.hashes['planning/epics.md'],'0'.repeat(64)),'1.1']
  ]) {
    await put(f.root,name,text);
    const before = await snapshot(f.root);
    assert.equal((await invoke(f,'change','check','--story',id,'--json')).code,1,name);
    assert.equal((await invoke(f,...check)).code,1,name);
    assert.equal((await invoke(f,'change','close','story-'+id.replace('.','-'))).code,1,name);
    assert.deepEqual(await snapshot(f.root),before);
    await put(f.root,name,current[name]);
  }
});

for (const version of workflowUpgradeSources) for (const setup of [true,false]) {
  test('preserve native '+version+' links and blockers with setup='+setup,async t=>{
    const f = await localMethod(t);
    await nativeTickets(f.root,true);
    const connection = await invoke(f,'connect'); assert.equal(connection.code,0,connection.err);
    const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json',import.meta.url),'utf8'));
    input.story.source = index;
    await put(f.root,'input.json',JSON.stringify(input));
    assert.equal((await invoke(f,'change','create','--story','1.2','--input','input.json')).code,0);
    const blocked = await invoke(f,...check);
    assert.equal(blocked.json.dependencyState,'blocked');
    const before = await snapshot(f.root);
    await put(f.root,config,before[config].replace(cliVersion,version));
    if (setup) await put(f.root,receipt,frozen[receipt].replaceAll('0.5.1',version));
    const skills = releasedSkills[version];
    if (skills) await installPreviousSkills(f.root,skills);
    const old = await files(f.root);
    const preview = await invoke(f,'update','--dry-run','--json');
    assert.deepEqual(await files(f.root),old);
    const updated = await invoke(f,'update','--json');
    assert.equal(updated.code,0,updated.out);
    assert.deepEqual(updated.json.files,preview.json.files);
    const stable = await files(f.root);
    assert.equal(JSON.parse(stable[config][0]).madOpenSpecVersion,cliVersion);
    if (setup) assert.deepEqual(JSON.parse(stable[receipt][0]),JSON.parse(old[receipt][0].replaceAll(version,cliVersion)));
    else assert.equal(stable[receipt],undefined);
    if (skills) await checkUpdatedSkills(f.root,preview.json.files,skills);
    for (const name of [registry,index,tasks,marker]) assert.deepEqual(stable[name],old[name]);
    assert.deepEqual((await invoke(f,...check)).json,blocked.json);
    assert.deepEqual((await invoke(f,'update','--json')).json.files,[]);
    assert.deepEqual(await files(f.root),stable);
  });
}

test('setup-only upgrade respects nested OpenSpec root and edited skills',async t=>{
  const f = await localMethod(t);
  const state = JSON.parse(frozen[receipt]);
  state.settings.openspecRoot = 'nested';
  state.steps.push({id:'openspec',actual:'2.1.1',expected:'2.1.1',result:'completed'});
  await put(f.root,receipt,JSON.stringify(state));
  await mkdir(path.join(f.root,'nested'));
  await rename(path.join(f.root,'openspec'),path.join(f.root,'nested/openspec'));
  const edited = 'nested/.agents/skills/openspec-propose/SKILL.md';
  await put(f.root,edited,'local edit');
  const before = await files(f.root);
  assert.equal((await invoke(f,'update','--json')).json.issues[0].code,'UPDATE_CONFLICT');
  assert.deepEqual(await files(f.root),before);
  await put(f.root,edited,await openSkillContent('openspec-propose'));
  const result = await invoke(f,'update','--json');
  assert.equal(result.code,0,result.out);
  const after = await snapshot(f.root);
  assert.equal(config in after,false);
  for (const name of openSkills) assert.equal(after['nested/.agents/skills/'+name+'/SKILL.md'],await openSkillContent(name));
});

test('a new ticket in a migrated initiative needs no legacy key',async t=>{
  const f = await migrated(t,cliVersion,false);
  await put(f.root,index,frozen[index]+'[[entry]]\nid=3\ntype="story"\ntitle="New work"\nafter=[]\n');
  await put(f.root,'archive-v6/_bmad/_config/manifest.yaml','installation: { version: 6.12.4 }');
  const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json',import.meta.url),'utf8'));
  input.story = {id:'1.3',source:index};
  await put(f.root,'input.json',JSON.stringify(input));
  const result = await invoke(f,'change','create','--story','1.3','--input','input.json');
  assert.equal(result.code,0,result.err);
  const links = JSON.parse((await snapshot(f.root))[registry]).stories;
  assert.equal(links['1.3'].original,undefined);
  assert.deepEqual(links['1.2'],JSON.parse(frozen[registry]).stories['1.2']);
  assert.equal((await invoke(f,'change','check','--story','1.3','--json')).json.dependencyState,'ready');
});

test('a matching original marker cannot authorize a different scoped owner during preparation', async t => {
  const f = await migrated(t, cliVersion, false);
  const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json', import.meta.url), 'utf8'));
  input.story.source = index;
  await put(f.root, 'input.json', JSON.stringify(input));
  for (const substitution of [{statusKey:'other#1.2'}, {source:'other/tickets.toml'}, {storyFile:'other.md'}]) {
    const data = JSON.parse(frozen[registry]);
    Object.assign(data.stories['1.2'], substitution);
    await put(f.root, registry, JSON.stringify(data));
    const before = await snapshot(f.root);
    const result = await invoke(f, 'change', 'create', '--story', '1.2', '--input', 'input.json');
    assert.match(result.err, /CHANGE_CONFLICT/);
    assert.deepEqual(await snapshot(f.root), before);
  }
});

test('migrated and native closures survive later spec edits but reject substituted evidence', async t => {
  const f = await migrated(t, cliVersion, false);
  await put(f.root, index, frozen[index] + [3,4].map(id =>
    '[[entry]]\nid='+id+'\ntype="story"\ntitle="Work '+id+'"\nafter=['+(id-1)+']\n').join(''));
  const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json', import.meta.url), 'utf8'));
  input.story = {id:'1.3', source:index};
  input.capabilities[0].requirements[0].name = 'Review invitations';
  await put(f.root, 'input.json', JSON.stringify(input));
  const created = await invoke(f, 'change', 'create', '--story', '1.3', '--input', 'input.json');
  assert.equal(created.code, 0, created.err);
  await put(f.root, 'openspec/changes/story-1-3/design.md', '# Design');
  const dependent = () => invoke(f, 'change', 'check', '--story', '1.4', '--json');
  for (const id of [2,3]) {
    const file = tasks.replace('story-1-2','story-1-'+id);
    await put(f.root, file, (await readFile(path.join(f.root, file), 'utf8')).replaceAll('[ ]','[x]'));
    const result = await invoke(f, 'change', 'close', 'story-1-'+id);
    assert.equal(result.code, 0, result.err);
    assert.equal((await dependent()).json.dependencyState, id === 2 ? 'blocked' : 'ready');
  }
  await put(f.root, 'openspec/specs/invitations/spec.md', '# Later revision');
  const stable = await files(f.root);
  const links = JSON.parse(stable[registry][0]).stories;
  assert.deepEqual(links['1.2'].original, JSON.parse(frozen[registry]).stories['1.2'].original);
  assert.equal(links['1.3'].original, undefined);
  for (const id of ['1.2','1.3']) {
    const close = () => invoke(f, 'change', 'close', links[id].changeId);
    const beforeRetry = await files(f.root);
    assert.equal((await close()).code, 0);
    assert.equal((await dependent()).json.dependencyState, 'ready');
    assert.deepEqual(await files(f.root), beforeRetry);
    const archiveMarker = path.join(links[id].archivePath, '.mad-openspec-link.json');
    if (id === '1.2') assert.equal(stable[archiveMarker][0], frozen[marker]);
    for (const [file, text] of [[archiveMarker, '{}'], [config, stable[config][0].replace('initiative-demo','initiative-other')]]) {
      await put(f.root, file, text);
      const before = await files(f.root);
      assert.equal((await close()).code, 1);
      assert.equal((await dependent()).code, 1);
      assert.deepEqual(await files(f.root), before);
      await put(f.root, file, stable[file][0]);
    }
  }
  assert.equal(f.openspec.calls.filter(([name]) => name === 'archive').length, 2);
});

const releases = {
  '0.5.0': previousSkills, '0.5.1': previousSkills, ...releasedSkills
};
for (const [version, skills] of Object.entries(releases)) test('upgrade managed ticket workflows from '+version, async t => {
  const f = await migrated(t, version, false);
  await installPreviousSkills(f.root, skills);
  const edited = '.agents/skills/mad-openspec-apply/SKILL.md';
  const original = await readFile(path.join(f.root, edited), 'utf8');
  await put(f.root, edited, original+'\nLocal instructions\n');
  const before = await files(f.root);
  for (const flags of [['--dry-run'], []]) {
    const refusal = await invoke(f, 'update', '--json', ...flags);
    assert.equal(refusal.code, 1, refusal.out);
    assert.equal(refusal.json.issues[0].code, 'UPDATE_CONFLICT');
    assert.equal(refusal.json.issues[0].path, edited);
    assert.deepEqual(await files(f.root), before);
  }
  await put(f.root, edited, original);
  const restored = await files(f.root);
  const preview = await invoke(f, 'update', '--dry-run', '--json');
  assert.equal(preview.code, 0, preview.out);
  assert.deepEqual(await files(f.root), restored);
  const result = await invoke(f, 'update', '--json');
  assert.equal(result.code, 0, result.out);
  assert.deepEqual(result.json.files, preview.json.files);
  await checkUpdatedSkills(f.root,result.json.files,skills);
  const updated = await files(f.root);
  const repeat = await invoke(f, 'update', '--json');
  assert.equal(repeat.code, 0, repeat.out);
  assert.deepEqual(repeat.json.files, []);
  assert.deepEqual(await files(f.root), updated);
});
