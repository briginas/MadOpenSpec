import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rm} from 'node:fs/promises';
import path from 'node:path';
import {fixture, invoke, put, reader, tree} from './helpers/bmad7.ts';
import {snapshot} from './helpers/project.ts';
import {journalFile, withProjectLock} from '../src/state.ts';
import {methodManifest, ticketScript} from '../src/bmad7-install.ts';

const config = '.mad-openspec/config.json';
const manifest = '_bmad/_config/manifest.yaml';
const receipt = '.mad-openspec/setup-state.json';
const legacy = JSON.stringify({bmad:{version:'6.12.4'},madOpenSpecVersion:'0.3.3'});
const check = ['change','check','--story','1.1'];
const commands = [
  ['setup'],['setup','--dry-run'],['update'],['update','--dry-run'],['connect'],['status'],
  ['dependencies','extract'],check
];
async function refused(f: Awaited<ReturnType<typeof fixture>>, code:string, source:string, guidance:RegExp) {
  const before = await snapshot(f.root);
  for (const args of commands) {
    const result = await invoke(f,...args,'--json');
    assert.equal(result.code,1,result.out);
    assert.equal(result.json.issues[0].code,code,result.out);
    assert.equal(result.json.issues[0].path,source);
    assert.match(result.json.issues[0].message,guidance);
    assert.notEqual(result.json.dependencyState,'ready');
  }
  for (const args of [...commands,['status','--epic','1'],['change','progress','--story','1.1'],
    ['change','create','--story','1.1','--input','input.json'],['change','close','story-1-1']]) {
    const result = await invoke(f,...args);
    assert.equal(result.code,1);
    assert.match(result.out+result.err,guidance);
  }
  assert.deepEqual(await snapshot(f.root),before);
  assert.deepEqual(f.openspec.calls,[]);
}
for (const [file, contents] of [
  [config,legacy],
  [manifest,'installation:\n  version: 6.10.1\n'],
  [receipt,JSON.stringify({schemaVersion:1,settings:{bmadVersion:'6.12.4'},steps:[]})],
  [receipt,JSON.stringify({schemaVersion:1,settings:{},steps:[{id:'bmad',actual:'6.12.4'}]})]
]) test('legacy evidence alone prevents project operations for '+file,async t=>{
  const f = await fixture(t);
  await rm(path.join(f.root,methodManifest));
  await put(f.root,file,contents);
  await refused(f,'BMAD6_UNSUPPORTED',file,/0\.5\.1.*connect/);
});

test('reject former commands and preserve profile recovery evidence',async t=>{
  const f = await fixture(t);
  const backup = '.mad-openspec/bmad-profile-migration';
  await put(f.root,backup+'/original','untouched');
  await put(f.root,manifest,'installation: {version: 6.12.4}');
  const before = await snapshot(f.root);
  assert.doesNotMatch((await invoke(f,'--help')).out,/migrate|--begin|--finish|--abort/);
  assert.equal((await invoke(f,'--version')).code,0);
  for (const flag of ['--begin','--finish','--abort','--help']) {
    const result = await invoke(f,'migrate',flag);
    assert.equal(result.code,2);
    assert.match(result.err,/0\.5\.1/);
  }
  const issue = (await invoke(f,'setup','--json')).json.issues[0];
  assert.equal(issue.code,'SETUP_RECOVERY_REQUIRED');
  assert.match(issue.message,/профиля.*прежней версией/);
  assert.deepEqual(await snapshot(f.root),before);
  await rm(path.join(f.root,backup),{recursive:true});
  assert.equal((await invoke(f,'connect','--json')).json.issues[0].code,'SETUP_CONFLICT');
  await put(f.root,manifest,'broken');
  assert.equal((await invoke(f,'setup','--json')).json.issues[0].code,'SETUP_CONFLICT');
});

test('pending journal takes precedence before or after a switch, even when damaged',async t=>{
  const f = await fixture(t);
  await tree(f.root);
  assert.equal((await invoke(f,'connect')).code,0);
  f.openspec.calls.length = 0;
  await put(f.root,journalFile,'{broken');
  await refused(f,'MIGRATION_PENDING',journalFile,/версией CLI, которая начала/);
  await put(f.root,config,legacy);
  await put(f.root,journalFile,'{}');
  await refused(f,'MIGRATION_PENDING',journalFile,/версией CLI, которая начала/);
  await assert.rejects(withProjectLock(f.root,async()=>assert.fail()),{code:'MIGRATION_PENDING'});
});

test('journal appearing during a ticket read invalidates readiness',async t=>{
  const f = await fixture(t);
  await tree(f.root);
  assert.equal((await invoke(f,'connect')).code,0);
  await put(f.root,ticketScript,reader+`
p=pathlib.Path(args[2])/'${journalFile}'
p.parent.mkdir(exist_ok=True)
p.write_text('{}')
`);
  for (const args of [check,['status']]) {
    const result = await invoke(f,...args,'--json');
    assert.equal(result.code,1,result.out);
    assert.equal((result.json.stories?.[0] ?? result.json).dependencyState,'unknown');
    assert.ok(result.json.issues.some((issue:{path:string})=>issue.path === journalFile));
    await rm(path.join(f.root,journalFile));
  }
});
