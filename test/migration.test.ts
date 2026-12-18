import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile, writeFile, stat, rm, rename, symlink, mkdir, appendFile} from 'node:fs/promises';
import {configuredFixture, readyChangeFixture, snapshot} from './helpers/project.ts';
import {invoke, put, ticket, tree, initiative} from './helpers/bmad7.ts';
import {createChange} from '../src/create.ts';
import {closeChange} from '../src/close.ts';
import {registryFile, configFile} from '../src/migration-source.ts';

type Fixture = Awaited<ReturnType<typeof configuredFixture>>;
const cli = (f:Fixture,...args:string[])=>invoke({root:f.root,openspec:f.adapter},...args,'--json');
const begin = (f:Fixture,...args:string[])=>cli(f,'migrate','--begin',...args);
const preview = (f:Fixture)=>begin(f,'--dry-run');
async function files(root:string) {
  const data = await snapshot(root);
  return Promise.all(Object.keys(data).sort().map(async key =>
    [key,data[key],(await stat(path.join(root,key),{bigint:true})).mtimeNs]));
}
async function edit(root:string,file:string,from:string,to:string) {
  const name = path.join(root,file);
  const old = await readFile(name,'utf8');
  assert.ok(old.includes(from),from);
  await writeFile(name,old.replace(from,to));
}

test('begin preview uses configured paths, sprint keys and registered files without writes', async t=>{
  const f = await configuredFixture(t);
  const file = 'records/member.md';
  await put(f.root,file,'Status: ready-for-dev\n');
  await createChange(f.project,{storyId:'1.2',input:f.input,storyFile:file},f.adapter);
  await edit(f.root,f.paths.epics,'**Dependencies:** none','**Dependencies:** Story 1.2');
  const before = await files(f.root);
  const result = await preview(f);
  assert.equal(result.code,0,result.out);
  assert.equal(result.json.mappings[0].dependencyState,'blocked');
  assert.equal(result.json.mappings[1].statusKey,'1-2-invite-member');
  assert.equal(result.json.mappings[1].changeId,'story-1-2');
  assert.equal(result.json.mappings[1].index,null);
  for (const name of [file,f.paths.epics,f.paths.sprintStatus,registryFile]) assert.ok(result.json.files.includes(name));
  assert.deepEqual(await files(f.root),before);
  await put(f.root,file,'Status: done\n');
  assert.equal((await preview(f)).json.issues[0].code,'INVALID_STORY_FILE');
});

test('begin rejects an unknown graph, pending operations and invalid ownership',async t=>{
  const f=await readyChangeFixture(t);
  await edit(f.root,f.paths.epics,'**Dependencies:** none','**Dependencies:** unclear');
  assert.equal((await preview(f)).code,1);
  await edit(f.root,f.paths.epics,'unclear','none');
  for (const phase of ['creating','archiving','archived','recovery-required']) {
    await edit(f.root,registryFile,'"active"','"'+phase+'"');
    assert.equal((await preview(f)).code,1,phase);
    await edit(f.root,registryFile,'"'+phase+'"','"active"');
  }
  await rm(path.join(f.changeDir,'.mad-openspec-link.json'));
  assert.equal((await preview(f)).json.issues[0].code,'CHANGE_CONFLICT');
});

test('begin preserves the baseline and blocks ordinary writers and readiness until recovery',async t=>{
  const f=await readyChangeFixture(t);
  const started=await begin(f);
  assert.equal(started.code,0,started.out);
  const saved=await files(f.root);
  assert.equal((await begin(f)).code,0);
  assert.deepEqual(await files(f.root),saved);
  await rm(path.join(f.root,f.paths.manifest));
  for (const args of [['setup'],['update'],['connect'],['status'],['change','check','--story','1.2']]) {
    const result=await cli(f,...args);
    assert.equal(result.code,1,result.out);
    assert.equal(result.json.issues[0].code,'MIGRATION_PENDING');
    assert.notEqual(result.json.dependencyState,'ready');
  }
  await assert.rejects(closeChange(f.project,f.link.changeId,f.adapter),{code:'MIGRATION_PENDING'});
  const journal='.mad-openspec/migration/pending.json';
  await put(f.root,journal,'{}');
  assert.equal((await begin(f)).json.issues[0].code,'INVALID_MIGRATION');
  assert.equal(await readFile(path.join(f.root,journal),'utf8'),'{}');
});

test('a concurrent begin invalidates a readiness snapshot',async t=>{
  const f=await configuredFixture(t);
  const {readDependencyContext}=await import('../src/dependencies.ts');
  const context=await readDependencyContext(f.project);
  assert.equal((await begin(f)).code,0);
  assert.equal((await context.verifyUnchanged())[0].code,'SOURCE_CHANGED');
});

const finish = (f:Fixture,...flags:string[])=>cli(f,'migrate','--finish','--initiative',initiative,...flags);
const checkTarget = (f:Fixture)=>finish(f,'--dry-run');
const index = initiative+'/tickets/epic-1/tickets/tickets.toml';

async function convert(f:Fixture, rows=[ticket('1.1'),ticket('1.2','ready-for-dev')]) {
  const {root,paths}=f;
  await rm(path.join(root,paths.manifest));
  await put(root,'.agents/skills/bmod-method/bmod.toml','[bmod]\ncode="method"\nversion="7.2.1"');
  await put(root,'_bmad/config.toml','[core]\noutput_folder="out"');
  await tree(root,rows);
  for (const file of [paths.epics,paths.sprintStatus]) {
    await mkdir(path.join(root,initiative,'archive-v6'),{recursive:true});
    await rename(path.join(root,file),path.join(root,initiative,'archive-v6',path.basename(file)));
  }
  for (const [id,key] of [[1,'1-1-create-team'],[2,'1-2-invite-member']])
    await edit(root,index,'id='+id,'id='+id+'\nv6_key="'+key+'"');
}
test('finish preview requires original sources, matching keys and status in one local initiative',async t=>{
  const f=await configuredFixture(t);
  assert.equal((await begin(f)).code,0);
  await convert(f);
  const initial=await files(f.root);
  const ok=await checkTarget(f);
  assert.equal(ok.code,0,ok.out);
  assert.equal(ok.json.mappings[0].index,index);
  assert.deepEqual(await files(f.root),initial);
  await put(f.root,f.paths.manifest,'installation:\n  version: 6.12.4\n');
  assert.equal((await finish(f)).json.issues[0].code,'SETUP_CONFLICT');
  await rm(path.join(f.root,f.paths.manifest));
  const original=await readFile(path.join(f.root,index),'utf8');
  for (const bad of [original.replace('v6_key','missing'),original.replace('1-1-create-team','1-2-invite-member'),
    original.replace('1-1-create-team','swap').replace('1-2-invite-member','1-1-create-team').replace('swap','1-2-invite-member')]) {
    await put(f.root,index,bad);
    assert.equal((await checkTarget(f)).code,1);
  }
  await put(f.root,index,original);
  await symlink(path.dirname(f.root),path.join(f.root,'out/initiative-external'));
  assert.equal((await cli(f,'migrate','--finish','--initiative','out/initiative-external','--dry-run')).json.issues[0].code,'UNSAFE_PATH');
  await symlink(initiative.slice(4),path.join(f.root,'out/initiative-alias'));
  assert.equal((await cli(f,'migrate','--finish','--initiative','out/initiative-alias','--dry-run')).code,1);
  await tree(f.root,undefined,'out/initiative-other');
  assert.equal((await cli(f,'migrate','--finish','--initiative','out/initiative-other','--dry-run')).code,1);
  const plan=path.join(initiative,'tickets/epic-1/tickets/story-item-2-plan.md');
  await edit(f.root,plan,'ready-for-dev','done');
  assert.equal((await checkTarget(f)).code,1);
  await edit(f.root,initiative+'/response.json','ready-for-dev','done');
  await edit(f.root,initiative+'/response.json','"state":"backlog"','"state":"done"');
  assert.equal((await checkTarget(f)).json.issues[0].code,'STATUS_MISMATCH');
  await edit(f.root,plan,'done','ready-for-dev');
  await appendFile(path.join(f.root,initiative,'archive-v6/epics.md'),'changed');
  assert.equal((await checkTarget(f)).json.issues[0].code,'SOURCE_CHANGED');
});

test('a folded story needs its original backup before links can move',async t=>{
  const f=await configuredFixture(t);
  const file='records/member.md';
  const backup='.v6-v7-migration-backup-test/'+file;
  const original='Status: ready-for-dev\n';
  await put(f.root,file,original);
  await createChange(f.project,{storyId:'1.2',input:f.input,storyFile:file},f.adapter);
  assert.equal((await begin(f)).code,0);
  await convert(f);
  await rm(path.join(f.root,file));
  assert.equal((await checkTarget(f)).json.issues[0].code,'MISSING_BACKUP');
  await put(f.root,backup,'different');
  assert.equal((await finish(f)).code,1);
  await put(f.root,backup,original);
  const result=await finish(f);
  assert.equal(result.code,0,result.out);
  const link=JSON.parse(await readFile(path.join(f.root,registryFile),'utf8')).stories['1.2'];
  assert.equal(link.original.storyFile,file);
  assert.equal(link.storyFile,null);
});

test('candidate keeps active edits and closed evidence after later main spec updates',async t=>{
  const f=await readyChangeFixture(t);
  const closed=await closeChange(f.project,f.link.changeId,f.adapter);
  await put(f.root,'openspec/specs/invitations/spec.md','# Later revision\n');
  f.input.story.id='1.1';
  f.input.capabilities[0].path='teams';
  await createChange(f.project,{storyId:'1.1',input:f.input},f.adapter);
  const tasks='openspec/changes/story-1-1/tasks.md';
  await edit(f.root,tasks,'[ ]','[x]');
  await put(f.root,'openspec/changes/story-1-1/design.md','# Custom design');
  assert.equal((await begin(f)).code,0);
  await convert(f,[ticket('1.1'),ticket('1.2','done')]);
  const before=await files(f.root);
  const result=await checkTarget(f);
  assert.equal(result.code,0,result.out);
  assert.deepEqual(await files(f.root),before);
  await appendFile(path.join(f.root,closed.archivePath!,'tasks.md'),'tampered');
  assert.equal((await checkTarget(f)).code,1);
});

test('missing receipt counts and a mismatched marker prevent begin',async t=>{
  const f=await readyChangeFixture(t);
  const closed=await closeChange(f.project,f.link.changeId,f.adapter);
  const raw=await readFile(path.join(f.root,registryFile),'utf8');
  const value=JSON.parse(raw);
  delete value.stories['1.2'].receipt.tasks;
  await put(f.root,registryFile,JSON.stringify(value));
  assert.equal((await begin(f)).code,1);
  await put(f.root,registryFile,raw);
  await edit(f.root,closed.archivePath!+'/.mad-openspec-link.json','epics.md','different.md');
  assert.equal((await begin(f)).code,1);
});

test('finish compares direct edges, inherited gates, review and transitive blockers for unlinked stories', async t=>{
  const f=await configuredFixture(t);
  await appendFile(path.join(f.root,f.paths.epics),'\n### Story 2.1: Next\n\n**Dependencies:** Story 1.2\n');
  await appendFile(path.join(f.root,f.paths.sprintStatus),'  2-1-next: backlog\n');
  await edit(f.root,f.paths.sprintStatus,'1-1-create-team: backlog','1-1-create-team: review');
  await edit(f.root,f.paths.sprintStatus,'1-2-invite-member: ready-for-dev','1-2-invite-member: done');
  await edit(f.root,f.paths.epics,'invite a member.\n\n**Dependencies:** none','invite a member.\n\n**Dependencies:** Story 1.1');
  const source=await begin(f);
  assert.equal(source.code,0,source.out);
  await convert(f,[ticket('1.1','in-review'),ticket('1.2','done',[1]),ticket('2.1','',['1.2'])]);
  await appendFile(path.join(f.root,initiative,'tickets/epic-2/tickets/tickets.toml'),'v6_key="2-1-next"\n');
  const result=await checkTarget(f);
  assert.equal(result.code,0,result.out);
  assert.equal(result.json.mappings[2].dependencyState,'blocked');
  const file=initiative+'/response.json';
  await edit(f.root,file,'"after":["1.2"]','"after":[]');
  const missing=await checkTarget(f);
  assert.equal(missing.code,1);
  assert.deepEqual(missing.json.issues.find((i:{code:string})=>i.code==='MIGRATION_MISMATCH').before.blockers,['2.1 -> 1.2 -> 1.1']);
  const data=JSON.parse(await readFile(path.join(f.root,file),'utf8'));
  data.tickets[2].after=['1.2'];
  data.tickets[2].gated_by=data.epics[1].gated_by=['epic-1'];
  await put(f.root,file,JSON.stringify(data));
  assert.equal((await checkTarget(f)).code,1);
});

test('a dropped completed dependency blocks migration even when both checks are ready',async t=>{
  const f=await configuredFixture(t);
  await edit(f.root,f.paths.sprintStatus,'1-1-create-team: backlog','1-1-create-team: done');
  await edit(f.root,f.paths.epics,'invite a member.\n\n**Dependencies:** none','invite a member.\n\n**Dependencies:** Story 1.1');
  assert.equal((await begin(f)).code,0);
  await convert(f,[ticket('1.1','done'),ticket('1.2','ready-for-dev')]);
  const result=await checkTarget(f);
  assert.equal(result.code,1);
  assert.equal(result.json.issues[0].before.readiness,'ready');
  assert.equal(result.json.issues[0].after.readiness,'ready');
});

test('finish preserves edited work and verifies live ownership without a setup receipt',async t=>{
  const f=await readyChangeFixture(t);
  const marker=path.join(f.changeDir,'.mad-openspec-link.json');
  const before=await readFile(marker);
  await edit(f.root,'openspec/changes/story-1-2/tasks.md','[x]','[ ]');
  assert.equal((await begin(f)).code,0);
  await convert(f);
  const result=await finish(f);
  assert.equal(result.code,0,result.out);
  assert.deepEqual(await readFile(marker),before);
  const project=await snapshot(f.root);
  assert.equal('.mad-openspec/setup-state.json' in project,false);
  assert.equal(JSON.parse(project[configFile]).bmad.initiative,initiative);
  const link=JSON.parse(project[registryFile]).stories['1.2'];
  assert.equal(link.original.statusKey,'1-2-invite-member');
  assert.equal(link.source,index);
  const report=await cli(f,'status');
  assert.equal(report.json.stories[1].tasks.remaining,1);
  assert.equal((await invoke({root:f.root,openspec:f.adapter},'change','progress','--story','1.2')).code,0);
  assert.equal((await cli(f,'connect','--initiative',initiative)).code,0);
  const stable=await files(f.root);
  assert.equal((await finish(f)).code,0);
  assert.deepEqual(await files(f.root),stable);
  await edit(f.root,configFile,'"links":','"missing":');
  assert.equal((await finish(f)).json.issues[0].code,'INVALID_CONFIG');
  await put(f.root,configFile,project[configFile]);
  await rm(path.join(f.root,registryFile));
  assert.equal((await cli(f,'connect','--initiative',initiative)).code,1);
  await put(f.root,registryFile,project[registryFile]);
  await edit(f.root,index,'1-2-invite-member','1-2-other');
  assert.equal((await cli(f,'change','check','--story','1.2')).code,1);
  await put(f.root,index,project[index]);
  await edit(f.root,registryFile,'1-2-invite-member','1-2-other');
  assert.equal((await cli(f,'change','check','--story','1.2')).code,1);
});

const abort = (f:Fixture)=>cli(f,'migrate','--abort');

test('interrupted document conversion requires the original files before abort',async t=>{
  const f=await readyChangeFixture(t);
  const old=await snapshot(f.root);
  assert.equal((await begin(f)).code,0);
  await rm(path.join(f.root,f.paths.manifest));
  await rename(path.join(f.root,f.paths.epics),path.join(f.root,'moving.md'));
  assert.equal((await abort(f)).code,1);
  assert.equal((await checkTarget(f)).code,1);
  await put(f.root,f.paths.manifest,old[f.paths.manifest]);
  await put(f.root,f.paths.epics,'conflict');
  assert.equal((await abort(f)).code,1);
  await put(f.root,f.paths.epics,old[f.paths.epics]);
  const method='.agents/skills/bmod-method/bmod.toml';
  await put(f.root,method,'partial install');
  assert.equal((await abort(f)).json.issues[0].path,method);
  await rm(path.join(f.root,method));
  const restored=await abort(f);
  assert.equal(restored.code,0,restored.out);
  assert.equal((await cli(f,'status')).code,0);
  const current=await snapshot(f.root);
  for (const [file,original] of Object.entries(old)) assert.equal(current[file],original,file);
  assert.equal((await abort(f)).code,1);
});

test('retry or abort after a partial publication preserves edits and checks the journal',async t=>{
  const f=await readyChangeFixture(t);
  const original=await snapshot(f.root);
  assert.equal((await begin(f)).code,0);
  await convert(f);
  const read=(name:string)=>readFile(path.join(f.root,name),'utf8');
  const tasks=f.adapter.tasks;
  f.adapter.tasks=async id=>{
    if (JSON.parse(await read(configFile)).schemaVersion===3) throw new Error('interrupted after connection');
    return tasks(id);
  };
  const failed=await finish(f);
  assert.equal(failed.code,1,failed.out);
  assert.match(failed.out,/interrupted after connection/);
  f.adapter.tasks=tasks;
  const partial=await snapshot(f.root);
  const journal='.mad-openspec/migration/pending.json';
  assert.ok(partial[journal]);
  assert.equal((await cli(f,'status')).code,1);
  // Recreate each prefix of the same durable transaction.
  for (const count of [2,1,0]) {
    await put(f.root,journal,partial[journal]);
    await put(f.root,configFile,count===2?partial[configFile]:original[configFile]);
    await put(f.root,registryFile,count>0?partial[registryFile]:original[registryFile]);
    const preview=await checkTarget(f);
    assert.equal(preview.code,0,preview.out);
    const retry=await finish(f);
    assert.equal(retry.code,0,retry.out);
    assert.equal(await read(configFile),partial[configFile]);
    assert.equal(await read(registryFile),partial[registryFile]);
    assert.equal(f.adapter.calls.some(([name])=>name==='archive'),false);
  }
  await put(f.root,journal,partial[journal]);
  await put(f.root,configFile,original[configFile]);
  await put(f.root,registryFile,'local edit');
  assert.equal((await finish(f)).code,1);
  assert.equal((await abort(f)).code,1);
  assert.equal(await read(registryFile),'local edit');
  await put(f.root,registryFile,partial[registryFile]);
  await appendFile(path.join(f.root,'_bmad/config.toml'),'\n# changed runtime');
  assert.equal((await finish(f)).code,1);
  await put(f.root,'_bmad/config.toml',partial['_bmad/config.toml']);
  await appendFile(path.join(f.root,index),'\n# concurrent edit');
  assert.equal((await finish(f)).code,1);
  assert.equal(await read(journal),partial[journal]);
  await rm(path.join(f.root,'.agents/skills/bmod-method'),{recursive:true});
  await rm(path.join(f.root,'_bmad'),{recursive:true});
  for (const name of [f.paths.manifest,f.paths.epics,f.paths.sprintStatus]) await put(f.root,name,original[name]);
  const restored=await abort(f);
  assert.equal(restored.code,0,restored.out);
  assert.equal(await read(registryFile),original[registryFile]);
  assert.equal(await read(configFile),original[configFile]);
  assert.equal((await cli(f,'change','check','--story','1.2')).code,0);
});

test('managed file publication resumes at every boundary without rewriting completed steps',async t=>{
  const f=await configuredFixture(t);
  const {publish}=await import('../src/migration-publication.ts');
  const names=['_bmad/custom/bmad-agent-pm.toml','_bmad/custom/bmad-agent-po.toml',registryFile,
    '.mad-openspec/setup-state.json','.mad-openspec/bmad-planning.md',configFile];
  const before=Object.fromEntries(names.map(name=>[name,'original '+name]));
  const after=Object.fromEntries(names.map(name=>[name,'new '+name]));
  for (const name of names) await put(f.root,name,before[name]);
  for (let stop=1;stop<=names.length;stop++) {
    let count=0;
    await assert.rejects(publish(f.root,before,after,async()=>{
      if (count++===stop) throw new Error('interrupted');
    }),/interrupted/);
    const times=async()=>Promise.all(names.slice(0,stop).map(async name=>(await stat(path.join(f.root,name),{bigint:true})).mtimeNs));
    const previous=await times();
    await publish(f.root,before,after,async()=>{});
    assert.deepEqual(await times(),previous);
    await publish(f.root,after,before,async()=>{});
  }
});
