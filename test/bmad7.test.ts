import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rm, symlink, readFile} from 'node:fs/promises';
import path from 'node:path';
import {snapshot} from './helpers/project.ts';
import {installation, hasMethod, methodManifest, ticketScript, queryTickets} from '../src/bmad7-install.ts';

import {ticketSnapshot} from '../src/bmad7-snapshot.ts';
import {readTicketTree} from '../src/bmad7.ts';
import {connectProject} from '../src/connect.ts';

import {initiative, fixture, invoke, put, ticket, tree, reader} from './helpers/bmad7.ts';

test('method pin, local store and read-only interface', async t => {
  const {root} = await fixture(t);
  assert.ok(await hasMethod(root));
  assert.equal((await installation(root)).output, path.join(root, 'out'));
  const before = await snapshot(root);
  await assert.rejects(queryTickets(root, initiative, undefined, async () => {throw Error('python3');}), {code:'MISSING_PREREQUISITE'});
  await assert.rejects(queryTickets(root, initiative, undefined, async () => ({
    code: 1, stdout: '', stderr: "ModuleNotFoundError: No module named 'yaml'"
  })), {code: 'MISSING_PREREQUISITE', message: /Check that Python 3\.11\+ and PyYAML are installed/});
  for (const stdout of ['bad', '{}', '[]', '{"tickets":[]}']) {
    await assert.rejects(queryTickets(root, initiative, undefined, async () => ({stdout, stderr:'', code:0})), {code:'INVALID_TICKET_RESPONSE'});
  }
  assert.deepEqual(await snapshot(root), before);
  await put(root, '_bmad/custom/ticketing-store-config.toml', '[tickets]\nstore="jira"');
  await assert.rejects(installation(root), {code:'UNSUPPORTED_STORE'});
  await put(root, methodManifest, '[bmod]\ncode="method"\nversion="7.3.0"');
  await assert.rejects(installation(root), {code:'UNSUPPORTED_VERSION'});
});

test('discovery, explicit selection and repeat connection preserve scoped identity', async t => {
  const f = await fixture(t);
  await tree(f.root);
  await tree(f.root, undefined, 'out/initiative-alt');
  const before = await snapshot(f.root);
  const ambiguous = await invoke(f,'connect','--json');
  assert.equal(ambiguous.code,1);
  assert.deepEqual(ambiguous.json.issues[0].candidates,['out/initiative-alt',initiative]);
  assert.equal((await invoke(f,'connect','--initiative',initiative,'--epics','x')).code,2);
  assert.deepEqual(await snapshot(f.root),before);
  await put(f.root,'_bmad/custom/config.user.toml','[core]\nactive_initiative="initiative-alt"');
  const result = await invoke(f,'connect','--initiative',initiative,'--json');
  assert.equal(result.code,0, result.out);
  assert.equal(result.json.config.bmad.initiative,initiative);
  assert.equal(result.json.config.bmad.version,'7.2.1');
  const connected = await snapshot(f.root);
  assert.equal((await invoke(f,'connect','--json')).json.config.bmad.initiative,initiative);
  assert.equal((await invoke(f,'connect','--initiative','out/initiative-alt')).code,1);
  assert.equal((await invoke(f,'change','create','--story','1.1','--input','input.json')).code,1);
  assert.equal((await invoke(f,'change','close','story-1-1')).code,1);
  assert.deepEqual(await snapshot(f.root),connected);
  await rm(path.join(f.root,'.mad-openspec/config.json'));
  assert.equal((await invoke(f,'connect','--json')).json.issues[0].code,'BACKLOG_AMBIGUOUS');
});

test('reject escapes, missing readers and conflicting registry keys before saving', async t => {
  const f = await fixture(t);
  const other = await fixture(t);
  await tree(f.root);
  await symlink(other.root,path.join(f.root,initiative,'tickets/outside'));
  assert.equal((await invoke(f,'connect','--json')).json.issues[0].code,'UNSAFE_PATH');
  await rm(path.join(f.root,initiative,'tickets/outside'));
  await rm(path.join(f.root,ticketScript));
  assert.equal((await invoke(f,'connect','--json')).json.issues[0].code,'MISSING_BMAD');
  await tree(f.root);
  await put(f.root,'.mad-openspec/registry.json',JSON.stringify({schemaVersion:1,stories:{'1.1':{source:'out/initiative-alt/tickets/epic-1/tickets/tickets.toml',statusKey:'out/initiative-alt#1.1',storyFile:null,changeId:'story-1-1',inputHash:'a'.repeat(64),phase:'active',archivePath:null,receipt:null}}}));
  const before = await snapshot(f.root);
  await assert.rejects(connectProject(f.root,{},f),{code:'CHANGE_CONFLICT'});
  assert.deepEqual(await snapshot(f.root),before);
});

test('the adapter joins leaves and optional plans by evidence, including colliding names', async t => {
  const {root} = await fixture(t);
  const states = ['','','draft','ready-for-dev','in-progress','blocked','in-review','built','done','dropped'];
  await tree(root,states.map((s,i)=>ticket('1.'+(i+1),s,[],[],i===1)));
  const before = await snapshot(root);
  const view = await readTicketTree(root,initiative,await ticketSnapshot(root,initiative));
  assert.deepEqual(view.backlog.map(r=>view.statuses.story(r.id).status), ['planned','backlog',...states.slice(2)]);
  assert.equal(view.backlog[1].ticket?.plan,null);
  assert.match(view.backlog[2].ticket!.plan!,/item-3-plan/);
  assert.deepEqual(await snapshot(root),before);
  await put(root,initiative+'/tickets/epic-1/tickets/story-item-3-plan.md','---\nticket: 9\nstatus: draft\n---');
  const bad = await readTicketTree(root,initiative,await ticketSnapshot(root,initiative));
  assert.equal(bad.declarations[2].extractionState,'unknown');
  assert.equal(bad.declarations[1].extractionState,'known');
});

test('snapshot detects added plans, removals and edits', async t => {
  const {root} = await fixture(t);
  await tree(root);
  const view = await ticketSnapshot(root,initiative);
  assert.deepEqual(await view.verify(),[]);
  await put(root,initiative+'/tickets/epic-1/tickets/story-item-1-plan.md','new');
  await rm(path.join(root,initiative,'tickets/tickets.toml'));
  await put(root,'_bmad/config.toml','changed');
  const issues = await view.verify();
  assert.ok(issues.every(i=>i.code==='SOURCE_CHANGED'));
  for (const file of ['_bmad/config.toml',initiative+'/tickets/tickets.toml',initiative+'/tickets/epic-1/tickets']) assert.ok(issues.some(i=>i.path===file));
});

test('foreign links never provide progress or unblock another initiative', async t => {
  const f = await fixture(t);
  await tree(f.root,[ticket('1.1','done'),ticket('1.2','',[1])]);
  await connectProject(f.root,{},f);
  await put(f.root,'.mad-openspec/registry.json',JSON.stringify({schemaVersion:1,stories:{'1.1':{source:'out/initiative-alt/tickets/epic-1/tickets/tickets.toml',statusKey:'out/initiative-alt#1.1',storyFile:null,changeId:'story-1-1',inputHash:'a'.repeat(64),phase:'active',archivePath:null,receipt:null}}}));
  const status = await invoke(f,'status','--json');
  assert.equal(status.code,1);
  assert.equal(status.json.stories[0].changeId,null);
  assert.equal(status.json.stories[0].workflowState,'unknown');
  assert.equal(status.json.stories[1].dependencyState,'unknown');
  assert.match((await invoke(f,'change','progress','--story','1.1')).err,/CHANGE_CONFLICT/);
  assert.equal((await invoke(f,'change','check','--story','1.2','--json')).json.dependencyState,'unknown');
});

test('status shares scoped ticket evidence across all views and never creates files', async t => {
  const f = await fixture(t);
  await tree(f.root,[ticket('1.1','',[],[],true),ticket('1.2','built',[1]),ticket('1.3','in-review')]);
  const before = await snapshot(f.root);
  const preview = await invoke(f,'status','--json');
  assert.equal(preview.json.summary.stage,'not-connected',preview.out);
  assert.equal(preview.json.stories[0].dependencyState,'unknown');
  assert.deepEqual(await snapshot(f.root),before);
  await connectProject(f.root,{},f);
  const after = await snapshot(f.root);
  assert.deepEqual(Object.keys(after).filter(k=>!(k in before)),['.mad-openspec/config.json']);
  const result = await invoke(f,'status','--json');
  assert.equal(result.code,0,result.out);
  assert.equal(result.json.inputs.initiative.path,initiative);
  assert.equal(result.json.stories[0].ticket.plan,null);
  assert.equal(result.json.stories[1].ticket.planStatus,'built');
  assert.equal(result.json.summary.counts['in-progress'],2);
  for (const flags of [[],['--summary'],['--epic','1']]) {
    const {out} = await invoke(f,'status',...flags);
    assert.match(out,/initiative-demo/);
    assert.match(out,/built/);
    assert.doesNotMatch(out,/Sprint status/);
  }
  assert.deepEqual(await snapshot(f.root),after);
  await put(f.root,initiative+'/tickets/epic-1/tickets/story-item-2-plan.md','---\nticket: 9\nstatus: built\n---');
  const broken = await invoke(f,'status','--json');
  assert.equal(broken.code,1);
  assert.equal(broken.json.stories[1].dependencyState,'unknown');
  assert.equal(broken.json.stories[2].dependencyState,'ready');
});

test('inspection detects a plan appearing during find and invokes each lookup once', async t => {
  const f = await fixture(t);
  await tree(f.root,[ticket('1.1'),ticket('1.2','',[1]),ticket('1.3','',[1])]);
  await connectProject(f.root,{},f);
  await put(f.root,ticketScript,reader+`
if action=='find':
    with open('queries.txt','a') as log:
        log.write(args[6]+'\\n')
    if args[6]=='1.3':
        (home/'tickets'/'story-item-1-plan.md').write_text('---\\nticket: 1\\nstatus: done\\n---')
`);
  const result = await invoke(f,'change','check','--story','1.2','--json');
  assert.equal(result.json.dependencyState,'unknown',result.out);
  assert.ok(result.json.issues.some((i:{code:string})=>i.code==='SOURCE_CHANGED'));
  assert.equal(await readFile(path.join(f.root,'queries.txt'),'utf8'),'1.1\n1.2\n1.3\n');
});

test('structured pins, inherited gates and transitive blockers stay distinct', async t => {
  const f = await fixture(t);
  const rows = [ticket('1.1','in-review'),ticket('1.2','built'),ticket('2.1','done',['1.1']),ticket('2.2','',[1]),
    ticket('3.1','',['epic-1']),ticket('4.1','',[],['epic-1'])];
  await tree(f.root, rows);
  await connectProject(f.root,{},f);
  const extraction = await invoke(f,'dependencies','extract','--json');
  assert.equal(extraction.code,0,extraction.out);
  assert.deepEqual(extraction.json.stories[0].dependsOn,[]);
  assert.deepEqual(extraction.json.stories[3].dependsOn,['2.1']);
  assert.deepEqual(extraction.json.stories[4].epicGates,['epic-1']);
  assert.deepEqual(extraction.json.stories[5].epicGates,['epic-1']);
  assert.equal(extraction.json.source.sha256,extraction.json.source.files[initiative+'/tickets/tickets.toml']);
  const status = await invoke(f,'status','--json');
  assert.equal(status.code,0,status.out);
  const check = await invoke(f,'change','check','--story','2.2','--json');
  assert.equal(check.code,1);
  assert.deepEqual(check.json.blockedBy[0].chain,['2.2','2.1','1.1']);
  assert.deepEqual(status.json.stories[3].blockedBy,check.json.blockedBy);
  for (const i of [4,5]) {
    const row = status.json.stories[i];
    assert.equal(row.dependencyState,'blocked');
    assert.deepEqual(row.blockedBy.map((b:{bmadStatus:string})=>b.bmadStatus),['in-review','built']);
    assert.deepEqual(row.blockedBy[1].chain,[row.storyId,'epic-1','1.2']);
  }
  rows[0] = ticket('1.1','done');
  rows[1] = ticket('1.2','done');
  await tree(f.root,rows,initiative,'in-progress');
  const open = await invoke(f,'change','check','--story','4.1','--json');
  assert.equal(open.json.blockedBy[0].type,'epic');
  await tree(f.root,rows);
  assert.equal((await invoke(f,'change','check','--story','4.1','--json')).json.dependencyState,'ready');
});

test('missing targets, cycles and conflicting pins leave independent branches usable', async t => {
  const f = await fixture(t);
  const data = await tree(f.root,[ticket('1.1','',[2]),ticket('1.2','',[1]),ticket('1.3','',['7.1']),ticket('2.1'),ticket('3.1'),ticket('4.1','',['epic-4'])]);
  await connectProject(f.root,{},f);
  await put(f.root,initiative+'/response.json',JSON.stringify({...data,unpinned_after:[{epic:'epic-2',after:'epic-1'}]}));
  const result = await invoke(f,'status','--json');
  assert.equal(result.code,1);
  assert.deepEqual(result.json.stories.map((r:{dependencyState:string})=>r.dependencyState),['invalid','invalid','invalid','unknown','ready','invalid']);
  assert.deepEqual(result.json.stories[0].issues[0].chain,['1.1','1.2','1.1']);
  assert.equal(result.json.stories[2].issues[0].dependency,'7.1');
  assert.equal((await invoke(f,'change','check','--story','3.1','--json')).code,0);
  assert.equal((await invoke(f,'dependencies','extract','--json')).code,1);
  await put(f.root,ticketScript,'import sys\nsys.exit("cycle through epic-a/1 -> epic-a/1")');
  const bad = await invoke(f,'change','check','--story','1.1','--json');
  assert.equal(bad.json.dependencyState,'invalid');
  assert.match(bad.json.issues[0].message,/cycle through/);
});

test('a done linked ticket requires a scoped marker, closed phase and verified archive and task receipt', async t => {
  const f = await fixture(t);
  await tree(f.root,[ticket('1.1','done'),ticket('1.2','',[1])]);
  const project = await connectProject(f.root,{},f);
  const {treeHashes} = await import('../src/close.ts');
  const id = '1.1', changeId = 'story-1-1', archivedAs = '2026-12-17-'+changeId;
  const archivePath = 'openspec/changes/archive/'+archivedAs;
  const source = initiative+'/tickets/epic-1/tickets/tickets.toml';
  const inputHash = 'a'.repeat(64);
  const marker = JSON.stringify({schemaVersion:1,storyId:id,source,changeId,inputHash});
  const link = {source,changeId,inputHash,statusKey:initiative+'#'+id,storyFile:null};
  const save = (props:object) => put(f.root,'.mad-openspec/registry.json',JSON.stringify({schemaVersion:1,stories:{[id]:{...link,...props}}}));
  const check = async (expected:string) => {
    const result = await invoke(f,'change','check','--story','1.2','--json');
    assert.equal(result.json.dependencyState,expected,result.out);
    assert.equal(result.code,expected==='ready'?0:1);
  };
  await put(f.root,'openspec/changes/'+changeId+'/.mad-openspec-link.json',marker);
  await save({phase:'active',archivePath:null,receipt:null});
  await check('blocked');
  await rm(path.join(f.root,'openspec/changes',changeId),{recursive:true});
  await put(f.root,archivePath+'/.mad-openspec-link.json',marker);
  await put(f.root,archivePath+'/tasks.md','- [x] 1.1 Done');
  await save({phase:'closed',archivePath,receipt:null});
  await check('unknown');
  const receipt = {archive:{change:changeId,archivedAs,path:archivePath,specsUpdated:true},deltaHashes:await treeHashes(project,path.join(f.root,archivePath)),mainSpecs:{'openspec/specs/x/spec.md':inputHash},tasks:{total:1,completed:0,remaining:1}};
  await save({phase:'closed',archivePath,receipt});
  await check('unknown');
  receipt.tasks = {total:1,completed:1,remaining:0};
  await save({phase:'closed',archivePath,receipt});
  await check('ready');
  assert.equal((await invoke(f,'status','--json')).json.stories[0].workflowState,'done');
  await put(f.root,archivePath+'/tasks.md','edited');
  await check('unknown');
  await put(f.root,archivePath+'/.mad-openspec-link.json','{}');
  await check('unknown');
});

test('incomplete reader responses, stale runtime and store changes cannot claim readiness', async t => {
  const f = await fixture(t);
  const data = await tree(f.root);
  await connectProject(f.root,{},f);
  await put(f.root,initiative+'/response.json',JSON.stringify({...data,tickets:[]}));
  const missing = await invoke(f,'change','check','--story','1.2','--json');
  assert.equal(missing.json.dependencyState,'unknown');
  assert.match(missing.json.issues[0].message,/1\.1/);
  const shipped = '.agents/skills/bmod-method/scripts/tickets.py';
  await put(f.root,shipped,'other');
  assert.equal((await invoke(f,'status','--json')).json.issues[0].code,'UNSUPPORTED_VERSION');
  await put(f.root,shipped,reader);
  await put(f.root,'_bmad/custom/ticketing-store-config.toml','[tickets]\nstore="linear"');
  const before = await snapshot(f.root);
  const result = await invoke(f,'change','check','--story','1.1','--json');
  assert.equal(result.json.issues[0].code,'UNSUPPORTED_STORE');
  assert.equal(result.code,1);
  assert.deepEqual(before,await snapshot(f.root));
});
