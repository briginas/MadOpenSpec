// Requires Python 3.11+ with PyYAML. Set BMAD7_TEST_ROOT to reuse a pinned planning installation offline.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {cp, mkdir, readFile, rename, stat, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {makeProjectFixture} from '../helpers/project.ts';
import {put} from '../helpers/bmad7.ts';
import {makeInstallers} from '../../src/installers.ts';
import {cliVersion} from '../../src/version.ts';

test('migrate a connected backlog using the pinned ticket and OpenSpec CLIs',async t=>{
  const {root,paths}=await makeProjectFixture(t);
  const cli=fileURLToPath(new URL('../../bin/mad-openspec.ts',import.meta.url));
  const run=async (...args:string[]) => {
    const {stdout}=await promisify(execFile)(process.execPath,[cli,...args],{cwd:root,env:{...process.env,OPENSPEC_TELEMETRY:'0'}});
    return stdout;
  };
  const json=async (...args:string[])=>JSON.parse(await run(...args,'--json'));
  const read=(file:string)=>readFile(path.join(root,file),'utf8');
  const registry=async()=>JSON.parse(await read('.mad-openspec/registry.json')).stories;
  const setup='.mad-openspec/setup-state.json';
  await put(root,setup,JSON.stringify({schemaVersion:1,settings:{userName:'Alex',communicationLanguage:'Russian',
    documentOutputLanguage:'English',bmadProfile:'planning',openspecRoot:'.'},steps:[
    {id:'bmad',actual:'6.12.4',expected:'6.12.4',result:'completed',profile:'planning'},
    {id:'mad-openspec-skills',actual:cliVersion,expected:cliVersion,result:'completed'}]}));
  await put(root,'.mad-openspec/bmad-planning.md',await readFile(new URL('../../assets/bmad-planning.md',import.meta.url),'utf8'));
  await put(root,paths.epics,(await read(paths.epics)).replace('invite a member.\n\n**Dependencies:** none',
    'invite a member.\n\n**Dependencies:** Story 1.1'));
  await run('connect','--epics',paths.epics,'--sprint-status',paths.sprintStatus,'--bmad-manifest',paths.manifest,'--openspec-root','.');
  const input=JSON.parse(await readFile(new URL('../fixtures/change-input.json',import.meta.url),'utf8'));
  const tasks='openspec/changes/story-1-2/tasks.md';
  for (const n of [1,2]) {
    const id='1.'+n;
    input.story.id=id;
    input.capabilities[0].path=n===1?'teams':'invitations';
    await put(root,'input.json',JSON.stringify(input));
    await run('change','create','--story',id,'--input','input.json');
    const dir='openspec/changes/story-1-'+n;
    await put(root,dir+'/design.md','# Design\n\n## Decisions\n\nPreserve edits.\n');
    const list=await read(dir+'/tasks.md');
    await put(root,dir+'/tasks.md',n===1?list.replaceAll('[ ]','[x]'):list.replace('[ ]','[x]'));
    if (n===1) await run('change','close','story-1-1');
  }
  const checks=()=>Promise.all(['1.1','1.2'].map(id=>json('change','check','--story',id)));
  const original=await registry(), previous=await checks(), progress=await run('change','progress','--story','1.2');
  await json('migrate','--begin','--dry-run');
  await json('migrate','--begin');
  // Simulate BMAD's document step. The production ticket reader and module files are unmodified.
  const backup=path.join(root,'.v6-v7-migration-backup-test');
  await mkdir(backup);
  await rename(path.join(root,'_bmad'),path.join(backup,'_bmad'));
  if (process.env.BMAD7_TEST_ROOT) {
    for (const dir of ['_bmad','.agents']) await cp(path.join(process.env.BMAD7_TEST_ROOT,dir),path.join(root,dir),{recursive:true});
  } else {
    const staging=await makeProjectFixture(t);
    const dir=path.join(staging.root,'installation');
    await mkdir(dir);
    await makeInstallers().bmad(dir,{bmadVersion:'7.2.1',bmadProfile:'planning',userName:'Alex',
      communicationLanguage:'Russian',documentOutputLanguage:'English'});
    for (const name of ['_bmad','.agents']) await rename(path.join(dir,name),path.join(root,name));
  }
  const initiative='_bmad-output/initiative-demo';
  const epic=initiative+'/tickets/epic-team';
  await put(root,initiative+'/initiative-demo.md','---\ntype: initiative\ntitle: Demo\n---\n');
  await put(root,initiative+'/tickets/tickets.toml','[[epic]]\nid=1\nslug="epic-team"\ntitle="Team"\n');
  await put(root,epic+'/epic-team.md','---\ntype: epic\ntitle: Team\nstatus: in-progress\n---\n');
  await put(root,epic+'/tickets/tickets.toml',`[[entry]]
id=1
type="story"
title="Create a team"
v6_key="1-1-create-team"
after=[]
[[entry]]
id=2
type="story"
title="Invite a member"
v6_key="1-2-invite-member"
after=[1]
`);
  for (const [id,status] of [[1,'done'],[2,'ready-for-dev']])
    await put(root,epic+'/tickets/story-item-'+id+'-plan.md',`---\nticket: ${id}\nstatus: ${status}\n---\nKeep this note.\n`);
  await mkdir(path.join(root,initiative,'archive-v6'));
  for (const file of [paths.epics,paths.sprintStatus])
    await rename(path.join(root,file),path.join(root,initiative,'archive-v6',path.basename(file)));
  const finish=['migrate','--finish','--initiative',initiative];
  const preview=await json(...finish,'--dry-run');
  assert.ok(preview.files.includes(setup));
  assert.equal(JSON.parse(await read(setup)).settings.bmadVersion,undefined);
  await json(...finish);
  const next=await registry();
  for (const id of Object.keys(original)) {
    for (const field of ['phase','archivePath','receipt','changeId','inputHash'])
      assert.deepEqual(next[id][field],original[id][field]);
    assert.equal(next[id].original.statusKey,original[id].statusKey);
  }
  assert.equal(JSON.parse(await read(setup)).settings.bmadVersion,'7.2.1');
  assert.match(await read('.mad-openspec/bmad-planning.md'),/Alex.*Russian.*English/);
  assert.deepEqual(await checks(),previous.map(check=>({...check,epicGates:[]})));
  assert.equal(await run('change','progress','--story','1.2'),progress);
  const old=path.join(root,original['1.1'].archivePath,'.mad-openspec-link.json');
  const time=(await stat(old,{bigint:true})).mtimeNs;
  await run('change','close','story-1-1');
  assert.equal((await stat(old,{bigint:true})).mtimeNs,time);
  await writeFile(path.join(root,tasks),(await read(tasks)).replaceAll('[ ]','[x]'));
  await run('change','close','story-1-2');
  assert.match(await read(epic+'/tickets/story-item-2-plan.md'),/status: done\n---\nKeep this note/);
  assert.equal((await json('status')).summary.counts.done,2);
});
