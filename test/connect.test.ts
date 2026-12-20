import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rename,rm,symlink} from 'node:fs/promises';
import path from 'node:path';
import {snapshot} from './helpers/project.ts';
import {fakeOpenSpec} from './helpers/openspec.ts';
import {fixture,initiative,invoke,put,ticket,tree} from './helpers/bmad7.ts';
import {connectProject} from '../src/connect.ts';
import {withProjectLock} from '../src/state.ts';

const config = '.mad-openspec/config.json';

test('a sole initiative binds to a custom local OpenSpec root and reconnects without writes',async t=>{
  const f = await fixture(t);
  await tree(f.root,[ticket('1.1','built'),ticket('1.2','',[1],[],true)]);
  const folder = 'Product specs';
  const root = path.join(f.root,folder);
  await put(f.root,folder+'/keep.md','unchanged');
  await rename(path.join(f.root,'openspec'),path.join(root,'openspec'));
  const before = await snapshot(f.root);
  const first = await connectProject(f.root,{openspecRoot:folder});
  assert.equal(first.sources.initiative.origin,'only-candidate');
  assert.equal(first.config.bmad.initiative,initiative);
  assert.equal(first.config.bmad.version,'7.2.1');
  assert.equal(first.config.schemaVersion,3);
  assert.deepEqual(first.config.openspec,{root:folder,version:'2.1.1',schema:'spec-driven'});
  const connected = await snapshot(f.root);
  assert.deepEqual(JSON.parse(connected[config]),first.config);
  assert.deepEqual(connected,{...before,[config]:connected[config]});
  const repeat = await connectProject(f.root);
  assert.deepEqual(repeat.config,first.config);
  assert.equal(repeat.sources.initiative.origin,'saved');
  await assert.rejects(connectProject(f.root,{openspecRoot:'.'}),{code:'CONFIG_ALREADY_EXISTS'});
  assert.deepEqual(await snapshot(f.root),connected);
});

test('external stores, missing indexes, incompatible tools and a busy lock leave files untouched',async t=>{
  const f = await fixture(t);
  await tree(f.root);
  const reject = async (code:string,openspec=f.openspec)=>{
    const before = await snapshot(f.root);
    await assert.rejects(connectProject(f.root,{},{openspec}),{code});
    assert.deepEqual(await snapshot(f.root),before);
  };
  await withProjectLock(f.root,()=>reject('PROJECT_LOCKED'));
  await reject('UNSUPPORTED_VERSION',fakeOpenSpec(f.root,{version:async()=>'2.0.0'}));
  await reject('UNSUPPORTED_OPENSPEC_ROOT',fakeOpenSpec(f.root,{context:async()=>({root:{path:f.root,source:'store'}})}));
  await put(f.root,'openspec/config.yaml','store: external');
  await reject('UNSUPPORTED_SCHEMA');
  await put(f.root,'openspec/config.yaml','schema: spec-driven');
  await put(f.root,'_bmad/custom/ticketing-store-config.toml','[tickets]\nstore="external"');
  await reject('UNSUPPORTED_STORE');
  await put(f.root,'_bmad/custom/ticketing-store-config.toml','[tickets]\nstore="repo"');
  await rm(path.join(f.root,initiative,'tickets/tickets.toml'));
  await reject('INVALID_TICKET_SOURCE');
});

test('paths outside the repository cannot become the initiative or OpenSpec root',async t=>{
  const f = await fixture(t), other = await fixture(t);
  await tree(f.root);
  await tree(other.root);
  await symlink(other.root,path.join(f.root,'escape'));
  const before = await snapshot(f.root), outside = await snapshot(other.root);
  for (const options of [{initiative:'escape/'+initiative},{openspecRoot:'escape'},{openspecRoot:'../outside'}]) {
    await assert.rejects(connectProject(f.root,options,f),{code:'UNSAFE_PATH'});
  }
  assert.deepEqual(await snapshot(f.root),before);
  assert.deepEqual(await snapshot(other.root),outside);
});

test('connect CLI reports ambiguous initiatives in text and JSON without writing',async t=>{
  const f=await fixture(t);
  for (const dir of ['out/initiative-a','out/initiative-b']) await tree(f.root,[ticket('1.1')],dir);
  const before=await snapshot(f.root);
  const result=await invoke(f,'connect','--json');
  assert.equal(result.code,1);
  assert.deepEqual(result.json.issues[0].candidates,['out/initiative-a','out/initiative-b']);
  assert.match((await invoke(f,'connect')).err,/BACKLOG_AMBIGUOUS.*--initiative/);
  assert.deepEqual(await snapshot(f.root),before);
});
