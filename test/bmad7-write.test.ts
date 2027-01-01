import {test, type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile, rm, symlink, stat} from 'node:fs/promises';
import {fixture, initiative, invoke, put, ticket, tree, reader, liveReader} from './helpers/bmad7.ts';
import {snapshot} from './helpers/project.ts';
import {readRegistry, writeRegistry} from '../src/state.ts';
import {connectProject} from '../src/connect.ts';
import {ticketForWrite} from '../src/bmad7-write.ts';
import {ticketScript} from '../src/bmad7-install.ts';
import {openSpecBin, runProcess} from '../src/openspec.ts';
import type {Task} from '../src/types.ts';

const dir = initiative+'/tickets/epic-1/tickets/';
const index = dir+'tickets.toml';
const leaf = dir+'story-2.md';
const plan = dir+'story-item-2-plan.md';
const change = 'openspec/changes/story-1-2/';
const create = ['change','create','--story','1.2','--input','input.json'];
const close = ['change','close','story-1-2'];

async function setup(t: TestContext, status = '', hasLeaf = true) {
  const f = await fixture(t);
  await tree(f.root,[ticket('1.1','done'),ticket('1.2',status,[1],[],hasLeaf),ticket('1.3','',[2])]);
  const project = await connectProject(f.root,{},f);
  const input = JSON.parse(await readFile(new URL('./fixtures/change-input.json',import.meta.url),'utf8'));
  input.story.source = index;
  await put(f.root,'input.json',JSON.stringify(input));
  return {...f,project,input};
}

test('write selection resolves the owning entry and protects the plan destination', async t => {
  const {root,project} = await setup(t,'built');
  const registry = await readRegistry(root);
  const selected = await ticketForWrite(project,'1.2',registry);
  assert.equal(selected.ticket.index,index);
  assert.equal(selected.ticket.leaf,leaf);
  assert.equal(selected.file,path.join(root,plan));
  assert.equal(selected.ticket.plan,plan);
  const bare = await ticketForWrite(project,'1.3',registry);
  assert.equal(bare.ticket.leaf,null);
  assert.equal(bare.ticket.plan,null);
  assert.match(bare.file,/story-item-3-plan.md$/);
  await symlink(path.join(root,index),bare.file);
  await assert.rejects(bare.verify(),{code:'SOURCE_CHANGED'});
  await assert.rejects(ticketForWrite(project,'1.3',registry),{code:'INVALID_TICKET_SOURCE'});
});

test('wrong index, missing ID, foreign flags and occupied change fail before writing', async t => {
  const f = await setup(t);
  const {root,input} = f;
  for (const invalid of [{...input,story:{id:'1.2',source:leaf}},
    {...input,references:[{path:leaf,requirementId:'REQ-23'}]}]) {
    await put(root,'bad.json',JSON.stringify(invalid));
    const before = await snapshot(root);
    assert.match((await invoke(f,...create.slice(0,-1),'bad.json')).err,/INVALID_(INPUT|REFERENCE)/);
    assert.deepEqual(await snapshot(root),before);
  }
  assert.match((await invoke(f,...create,'--story-file',leaf)).err,/INVALID_ARGUMENTS/);
  await put(root,change+'proposal.md','foreign');
  const before = await snapshot(root);
  assert.match((await invoke(f,...create)).err,/CHANGE_CONFLICT/);
  assert.deepEqual(await snapshot(root),before);
});

test('scoped create links the leaf, accepts ticket IDs and preserves edits and ownership', async t => {
  const f = await setup(t);
  const {root,input} = f;
  await put(root,'planning/prd.md','- **E01-REQ-01** — Invite a team member');
  input.references[0].requirementId = 'E01-REQ-01';
  await put(root,'input.json',JSON.stringify(input));
  const tickets = await snapshot(root,initiative);
  const result = await invoke(f,...create);
  assert.equal(result.code,0,result.err);
  const registry = await readRegistry(root);
  const link = registry.stories['1.2'];
  assert.equal(link.statusKey,initiative+'#1.2');
  assert.equal(link.source,index);
  assert.equal(link.storyFile,leaf);
  const proposal = await readFile(path.join(root,change,'proposal.md'),'utf8');
  for (const ref of [index,leaf,'E01-REQ-01']) assert.ok(proposal.includes(ref));
  await put(root,change+'proposal.md','Edited');
  const before = await snapshot(root);
  assert.equal((await invoke(f,...create)).code,0);
  assert.deepEqual(await snapshot(root),before);
  await put(root,'changed.json',JSON.stringify({...input,title:'Changed'}));
  assert.match((await invoke(f,...create.slice(0,-1),'changed.json')).err,/STORY_ALREADY_LINKED/);
  link.phase = 'creating';
  await writeRegistry(root,registry);
  await rm(path.join(root,change,'tasks.md'));
  assert.equal((await invoke(f,...create)).code,0);
  assert.match(await readFile(path.join(root,change,'tasks.md'),'utf8'),/\[ \]/);
  assert.equal(await readFile(path.join(root,change,'proposal.md'),'utf8'),'Edited');
  assert.equal(f.openspec.calls.filter(([name])=>name==='create').length,1);
  assert.deepEqual(await snapshot(root,initiative),tickets);
  link.phase = 'active';
  link.statusKey = 'out/initiative-alt#1.2';
  await writeRegistry(root,registry);
  assert.match((await invoke(f,...create)).err,/CHANGE_CONFLICT/);
  link.statusKey = initiative+'#1.2';
  await writeRegistry(root,registry);
  await put(root,change+'.mad-openspec-link.json','{}');
  assert.match((await invoke(f,...create)).err,/CHANGE_CONFLICT/);
});

test('a concurrent index edit stops artifact generation', async t => {
  const f = await setup(t,'',false);
  const status = f.openspec.status;
  f.openspec.status = async id => {
    await put(f.root,index,'# changed');
    return status(id);
  };
  assert.match((await invoke(f,...create)).err,/SOURCE_CHANGED/);
  assert.equal((await readRegistry(f.root)).stories['1.2'].phase,'creating');
  assert.equal((await snapshot(f.root))[change+'proposal.md'],undefined);
});

test('a newly unfinished prerequisite blocks resume without changing progress or tickets', async t => {
  const f = await setup(t);
  assert.equal((await invoke(f,...create)).code,0);
  await put(f.root,change+'tasks.md','- [x] 1.1 Design\n- [ ] 1.2 Implement\n');
  const check = ['change','check','--story','1.2','--json'];
  assert.equal((await invoke(f,...check)).json.dependencyState,'ready');
  await tree(f.root,[ticket('1.1','built'),ticket('1.2','',[1],[],true),ticket('1.3','',[2])]);
  const before = await snapshot(f.root);
  const progress = await invoke(f,'change','progress','--story','1.2');
  assert.match(progress.out,/✓ 1.1 Design\n→ 1.2 Implement/);
  const result = await invoke(f,...check);
  assert.equal(result.code,1);
  assert.equal(result.json.dependencyState,'blocked');
  assert.equal(result.json.blockedBy[0].storyId,'1.1');
  assert.deepEqual(await snapshot(f.root),before);
});

const skill = (name:string) => readFile(new URL('../skills/mad-openspec-'+name+'/SKILL.md',import.meta.url),'utf8');

for (const name of ['guide', 'prepare', 'apply', 'close']) {
  test(name+' numbers ordinary chat choices and reserves cards for other modes', async () => {
    const text = await skill(name);
    assert.equal(await readFile(new URL('../.agents/skills/mad-openspec-'+name+'/SKILL.md',import.meta.url),'utf8'),text);
    assert.match(text, /user's language for questions and prose choices.*commands and identifiers exact/);
    assert.match(text, /Ordinary chat:.*plain-text question with explicit choices.*Never call `request_user_input_async`, even when available/);
    assert.match(text, /End the turn.*Wait for the next user message without polling, setting a timeout or starting the offered action/);
    assert.match(text, /Only an explicit reply.*authorizes the offered action/);
    assert.match(text, /Silence, elapsed time, suggested or preselected options.*unrelated replies leave it pending/);
    assert.match(text, /Ordinary chat:.*one choice per line, numbered consecutively from 1 for each question/);
    assert.match(text, /one listed number selects that option once for the current pending question/);
    assert.match(text, /Accept exact commands and unambiguous text replies/);
    assert.match(text, /Never infer a selection from a number in a question.*answered or cancelled offer/);
    assert.match(text, /no pending question, a bare number authorizes nothing/);
    assert.match(text, /ambiguous or out of range.*take no action.*ask for clarification with the numbered choices.*end the turn again/);
    assert.match(text, /Other modes:.*Use `request_user_input_async` when available.*submitted choice.*same choices in text/);
    assert.equal(text.match(/request_user_input_async/g)?.length,2);
  });
}

test('guide separates story selection from a command and prepare renews approval after revisions', async () => {
  const guide = await skill('guide');
  assert.match(guide, /Guide is read-only/);
  assert.match(guide, /each story by its actual `storyId` and title/);
  assert.match(guide, /Selecting a story alone.*never authorizes a command/);
  assert.match(guide, /exact command.*`storyId` or linked `changeId`.*Stop here.*separate action choice/);
  assert.match(guide, /> 1\. Story 1\.2 .*\n> 2\. Story 1\.4 .*\n\nA reply of `2` selects story 1\.4/);
  assert.match(guide, /> 1\. `\$mad-openspec-prepare story 1\.4`\n> 2\. Stop here/);
  const prepare = await skill('prepare');
  assert.match(prepare, /validated plan.*approve the plan.*\$mad-openspec-apply story N\.M.*Request revisions.*selected `storyId`/);
  assert.match(prepare, /ordinary chat, list apply first and revisions second.*validated plan/);
  assert.match(prepare, /Choosing apply approves the presented plan.*fresh targeted dependency check/);
  assert.match(prepare, /refine the same linked change.*strict validation.*fresh approval/);
});

test('repair uses the current approval and targeted check before the first write', async () => {
  const apply = await skill('apply');
  assert.match(apply, /Require `phase: active`[\s\S]*ticket.initiative.*ticket.index.*ticket.epicSlug.*ticket.entryId/);
  assert.match(apply, /approval is missing, outdated or unclear.*before implementation/);
  assert.match(apply, /exit code 0 with valid JSON[\s\S]*schemaVersion: 1.*selected `storyId`[\s\S]*dependencyState: ready.*dependsOn[\s\S]*Empty `blockedBy` and `issues`/);
  assert.match(apply, /failed check alone leaves every task mark intact.*normal apply request describing what to fix is sufficient/);
  assert.match(apply, /every repair resume.*active link, ticket ownership, current plan approval and fresh targeted readiness.*before editing code or checkboxes or invoking upstream apply.*Stop on any failed prerequisite/);
});

test('repair distinguishes a unique task, ambiguity and a changed criterion', async () => {
  const apply = await skill('apply');
  assert.match(apply, /one clear match under an unchanged criterion.*without asking for a task number or extra permission/);
  assert.match(apply, /criterion is unclear or zero or several tasks match.*ask.*before editing.*ordinary chat.*numbered text choices and end the turn.*Repeat the checks on resume/);
  assert.match(apply, /number selects only the listed criterion or task.*cannot confirm closure/);
  assert.match(apply, /criterion changes, pause and follow the BMAD and prepare handoff/);
  assert.match(apply, /\$mad-openspec-prepare story N\.M.*same story ID, existing change ID[\s\S]*openspec validate <changeId> --strict.*Wait for approval.*fresh `mad-openspec change check --story N\.M --json`/);
});

test('repair checks the task line before editing and confirms sole pending work before handoff', async () => {
  const apply = await skill('apply');
  const repair = apply.split('## Repair after `all_done`')[1].split('## Implement and report')[0];
  const parts = repair.split('openspec instructions apply --change <changeId> --json');
  assert.equal(parts.length, 3);
  assert.match(parts[1], /confirm the change ID.*Only reopen a task at `all_done`/);
  assert.match(parts[1], /sourcePath.*line.*description and checked mark.*Stop before writing on any conflict.*Clear only that checkbox/);
  assert.doesNotMatch(parts[1], /openspec-apply-change/);
  assert.match(parts[2], /same change.*ready.*exactly one pending task.*path, line and description.*stop without further edits or upstream implementation.*invoke `openspec-apply-change` with the verified change ID/);
});

test('repair reports the failing example and checks before fresh progress or a diagnostic', async () => {
  const apply = await skill('apply');
  assert.match(apply, /rerun the original failing example against the approved criterion.*actual result.*project checks.*review the user requested/);
  assert.match(apply, /Withhold the closure offer.*task or required check is incomplete, unavailable or failed.*all_done/);
  assert.match(apply, /mad-openspec change progress --story N\.M.*exact stdout.*again for each completion message.*diagnostic in place of the checklist/);
});

test('repair cancels the previous offer and separates independent review, acceptance and close', async () => {
  const apply = await skill('apply');
  assert.match(apply, /Cancel any previous closure offer.*as soon as repair is requested.*reply to a cancelled offer cannot close/);
  assert.match(apply, /Where independent review applies.*passing independent recheck of the repair and then explicit user acceptance before offering closure/);
  assert.match(apply, /Earlier acceptance does not count.*Acceptance leaves the change open.*separate explicit decision to close the repaired change/);
  assert.match(apply, /successful repair permits one new offer.*Repeating a completion report never renews an offer/);
});

test('apply and close gate follow-up actions and preserve the final report output', async () => {
  const apply = await skill('apply');
  assert.match(apply, /Offer closure once, only when all tasks are complete and all applicable checks have passed/);
  assert.match(apply, /Close change `<changeId>`.*Leave the change open.*\$mad-openspec-close <changeId>.*actual linked `changeId`/);
  assert.match(apply, /ordinary chat, list close first and leave open second/);
  assert.match(apply, /Only an explicit close choice.*partial progress or failed checks.*Never repeat an unanswered offer/);
  assert.match(apply, /report the implementation and checks first.*question and choices before the final verbatim progress block or its read diagnostic/);
  const close = await skill('close');
  assert.match(close, /After successful closure.*project-wide `mad-openspec status --json`.*only if this confirms an unfinished story/);
  assert.match(close, /all stories are done or none can be confirmed unfinished, end with the report/);
  assert.match(close, /\$mad-openspec-guide.*Stop here.*explicit guide choice.*fresh project-wide story selection/);
  assert.match(close, /report the archive and BMAD outcome first.*question and choices before the final verbatim epic block or its read diagnostic/);
  assert.match(close, /ordinary chat, list guide first and stop second/);
  assert.match(close, /If close fails.*end with the closure diagnostic without offering guide/);
  for (const text of [apply, close]) {
    assert.match(text, /In ordinary chat or any text-only client.*End the turn there/);
    assert.match(text, /Outside ordinary chat with cards available.*report ending with that block or diagnostic.*separate card.*wait for a submitted choice/);
  }
});

test('packaged guidance keeps ticket scope, approval, targeted checks and task tracking together', async () => {
  const prepare = await skill('prepare');
  for (const term of ['ticket.index','ticket.leaf','ticket.plan','missing acceptance criteria','story.source']) assert.ok(prepare.includes(term));
  const apply = await skill('apply');
  for (const term of ['renewed approval','change check --story N.M --json','exact change ID','fresh targeted check','ticket.initiative']) assert.ok(apply.includes(term),term);
  const guide = await skill('guide');
  const close = await skill('close');
  assert.match(guide, /inputs.initiative/);
  assert.match(guide, /connect --initiative/);
  for (const text of [guide, prepare, apply]) {
    assert.match(text, /bmad-agent-pm/);
    assert.match(text, /bmad-agent-po/);
    assert.doesNotMatch(text, /bmad-sprint-planning|bmad-correct-course|epics\.md|BMAD 6/);
  }
  assert.match(apply, /missing, outdated or unclear/);
  assert.match(close, /receipt, archive and required main specs/);
  assert.match(close,/selected plan after verifying the archive/);
});

async function ready(t: TestContext, status = 'built', hasLeaf = true) {
  const f = await setup(t,status,hasLeaf);
  await put(f.root,ticketScript,liveReader);
  const result = await invoke(f,...create);
  assert.equal(result.code,0,result.err);
  await put(f.root,change+'design.md','# Design');
  await put(f.root,change+'tasks.md','- [x] 1.1 Complete\n');
  return f;
}

test('native apply exposes only the reopened task and preserves linked project evidence', async t => {
  const f = await ready(t);
  const {root} = f;
  const file = change+'tasks.md';
  const complete = '# Tasks\n\n- [x] 1.1 Send invitation\n- [x] 1.2 List pending invitations\n- [x] 1.3 Avoid duplicates\n\nLocal note.\n';
  const reopened = complete.replace('[x] 1.2','[ ] 1.2');
  await put(root,file,complete);
  await put(root,'invitations.json','{"pending":[]}');
  const before = await snapshot(root);
  const instructions = async (count: number) => {
    const result = await runProcess(process.execPath,[
      openSpecBin(),'instructions','apply','--change','story-1-2','--json'
    ],{cwd:root,env:{...process.env,OPENSPEC_TELEMETRY:'0'}});
    assert.equal(result.code,0,result.stderr);
    const data = JSON.parse(result.stdout);
    assert.equal(data.changeName,'story-1-2');
    assert.equal(data.state,count === 3 ? 'all_done' : 'ready');
    assert.deepEqual(data.progress,{total:3,complete:count,remaining:3-count});
    return data.tasks as Task[];
  };
  const initial = await instructions(3);
  const target = initial[1];
  assert.equal(target.sourcePath,path.join(root,file));
  assert.equal(complete.split('\n')[target.line-1],'- [x] '+target.description);
  assert.equal((await invoke(f,'change','check','--story','1.2','--json')).json.dependencyState,'ready');
  assert.deepEqual(await snapshot(root),before);

  await put(root,file,reopened);
  const pending = (await instructions(2)).filter(task=>!task.done);
  assert.deepEqual(pending,[{...target,done:false}]);
  const progress = await invoke(f,'change','progress','--story','1.2');
  assert.match(progress.out,/2 of 3 complete[\s\S]*→ 1\.2 List pending invitations/);
  assert.deepEqual(await snapshot(root),{...before,[file]:reopened});

  // Simulate the upstream repair and checkoff in the disposable project.
  const fixed = '{"pending":["invitation"]}';
  await put(root,'invitations.json',fixed);
  await put(root,file,complete);
  assert.deepEqual(await instructions(3),initial);
  assert.deepEqual(await snapshot(root),{...before,'invitations.json':fixed});
});

test('close keeps the plan unchanged on preflight and uncertain archive failures', async t => {
  const f = await ready(t);
  const {root,openspec} = f;
  const before = await snapshot(root,initiative);
  await put(root,change+'tasks.md','- [ ] 1.1 Pending');
  assert.match((await invoke(f,...close)).err,/INCOMPLETE_TASKS/);
  await put(root,change+'tasks.md','- [x] 1.1 Done');
  const validate = openspec.validate;
  openspec.validate = async ()=>{throw Error('strict failure');};
  assert.match((await invoke(f,...close)).err,/strict failure/);
  assert.equal(openspec.calls.some(([name])=>name==='archive'),false);
  openspec.validate = validate;
  const archive = openspec.archive;
  openspec.archive = async id => {await archive(id);throw Error('lost receipt');};
  for (let i=0;i<2;i++) assert.match((await invoke(f,...close)).err,/RECOVERY_REQUIRED/);
  assert.equal(openspec.calls.filter(([name])=>name==='archive').length,1);
  assert.deepEqual(await snapshot(root,initiative),before);
});

test('confirmed archive changes only the status scalar, unblocks a dependent and stays closed', async t => {
  const f = await ready(t);
  const {root,openspec} = f;
  const raw = '\uFEFF---\r\nticket: 2\r\nstatus: "built" # keep\r\nblocked_reason: reason\r\nassignee: Ada\r\n---\r\n## Review\r\nstatus: built\r\n';
  await put(root,plan,raw);
  const before = await snapshot(root,initiative);
  const check = ['change','check','--story','1.3','--json'];
  assert.equal((await invoke(f,...check)).json.dependencyState,'blocked');
  const archive = openspec.archive;
  openspec.archive = async id => {
    assert.equal((await readRegistry(root)).stories['1.2'].phase,'archiving');
    assert.deepEqual(await snapshot(root,initiative),before);
    return archive(id);
  };
  const result = await invoke(f,...close);
  assert.equal(result.code,0,result.err);
  assert.deepEqual(await snapshot(root,initiative),{...before,[plan]:raw.replace('"built"','"done"')});
  const link = (await readRegistry(root)).stories['1.2'];
  assert.equal(link.phase,'closed');
  assert.equal(link.receipt?.tasks.completed,1);
  assert.equal((await invoke(f,...check)).json.dependencyState,'ready');
  await put(root,'openspec/specs/invitations/spec.md','later change');
  const closed = await snapshot(root);
  assert.equal((await invoke(f,...close)).code,0);
  assert.equal((await invoke(f,...create)).code,0);
  assert.deepEqual(await snapshot(root),closed);
  assert.equal(openspec.calls.filter(([name])=>name==='archive').length,1);
});

test('a bare entry gets one minimal plan only after archive verification', async t => {
  const f = await ready(t,'',false);
  const before = await snapshot(f.root,initiative);
  assert.equal(before[plan],undefined);
  const result = await invoke(f,...close);
  assert.equal(result.code,0,result.err);
  assert.deepEqual(await snapshot(f.root,initiative),{...before,[plan]:'---\nticket: 2\nstatus: done\n---\n'});
});

test('a plan appearing during archive survives and recovery verifies evidence before resuming', async t => {
  const f = await ready(t,'');
  const {root,openspec} = f;
  const archive = openspec.archive;
  const edit = '---\nticket: 2\nstatus: done\n---\nNotes';
  openspec.archive = async id => {
    const receipt = await archive(id);
    await put(root,plan,edit);
    return receipt;
  };
  assert.match((await invoke(f,...close)).err,/SOURCE_CHANGED/);
  const registry = await readRegistry(root);
  const link = registry.stories['1.2'];
  assert.equal(link.phase,'archived');
  const main = 'openspec/specs/invitations/spec.md';
  const original = await readFile(path.join(root,main),'utf8');
  await put(root,main,'conflict');
  assert.match((await invoke(f,...close)).err,/RECOVERY_REQUIRED/);
  await put(root,main,original);
  link.receipt!.tasks.completed = 0;
  await writeRegistry(root,registry);
  assert.match((await invoke(f,...close)).err,/INVALID_TASK_RECEIPT/);
  link.receipt!.tasks.completed = 1;
  await writeRegistry(root,registry);
  const timestamp = (await stat(path.join(root,plan),{bigint:true})).mtimeNs;
  assert.equal((await invoke(f,...close)).code,0);
  assert.equal((await stat(path.join(root,plan),{bigint:true})).mtimeNs,timestamp);
  assert.equal(await readFile(path.join(root,plan),'utf8'),edit);
  assert.equal(openspec.calls.filter(([name])=>name==='archive').length,1);
});

test('retry preserves concurrent notes, then resumes after a failure between plan write and registry update', async t => {
  const f = await ready(t);
  const {root,openspec} = f;
  const archive = openspec.archive;
  const edit = '---\nticket: 2\nstatus: built\n---\nUpdated review';
  openspec.archive = async id => {
    const receipt = await archive(id);
    await put(root,plan,edit);
    return receipt;
  };
  assert.match((await invoke(f,...close)).err,/SOURCE_CHANGED/);
  assert.equal(await readFile(path.join(root,plan),'utf8'),edit);
  assert.equal((await readRegistry(root)).stories['1.2'].phase,'archived');
  // Stale read-back simulates a failed verification after the plan write.
  await put(root,ticketScript,reader);
  assert.equal((await invoke(f,...close)).code,1);
  assert.equal((await readRegistry(root)).stories['1.2'].phase,'archived');
  assert.equal(await readFile(path.join(root,plan),'utf8'),edit.replace('built','done'));
  const info = await stat(path.join(root,plan),{bigint:true});
  await put(root,ticketScript,liveReader);
  assert.equal((await invoke(f,...close)).code,0);
  assert.equal((await stat(path.join(root,plan),{bigint:true})).mtimeNs,info.mtimeNs);
  assert.equal((await readRegistry(root)).stories['1.2'].phase,'closed');
  assert.equal(openspec.calls.filter(([name])=>name==='archive').length,1);
});

test('blocked preparation reports the restriction on both calls and preserves refinements', async t => {
  const f = await setup(t);
  await tree(f.root, [ticket('1.1','built'), ticket('1.2','',[1],[],true)]);
  const tickets = await snapshot(f.root, initiative);
  const prepare = async () => {
    const result = await invoke(f, ...create);
    assert.equal(result.code, 0, result.err);
    assert.match(result.out, /Implementation requires a successful dependency check/);
    assert.match(result.out, /blocked[\s\S]*1\.1.*built/);
  };
  await prepare();
  await put(f.root, change+'design.md', 'Edited design');
  await put(f.root, change+'tasks.md', '- [ ] Edited tasks');
  const before = await snapshot(f.root);
  await prepare();
  assert.deepEqual(await snapshot(f.root), before);
  assert.deepEqual(await snapshot(f.root, initiative), tickets);
  assert.deepEqual(Object.keys((await readRegistry(f.root)).stories), ['1.2']);
  assert.equal(f.openspec.calls.filter(([name]) => name === 'create').length, 1);
});

test('preflight cannot archive different tasks or ownership than it verified', async t => {
  const f = await ready(t);
  const before = await snapshot(f.root, initiative);
  const validate = f.openspec.validate;
  for (const [file, edit] of [['tasks.md', '- [ ] New task'], ['.mad-openspec-link.json', '{}']]) {
    const original = await readFile(path.join(f.root, change, file), 'utf8');
    f.openspec.validate = async id => {
      const result = await validate(id);
      await put(f.root, change+file, edit);
      return result;
    };
    assert.match((await invoke(f, ...close)).err, /SOURCE_CHANGED/);
    assert.equal((await readRegistry(f.root)).stories['1.2'].phase, 'active');
    assert.deepEqual(await snapshot(f.root, initiative), before);
    await put(f.root, change+file, original);
  }
  assert.equal(f.openspec.calls.some(([name]) => name === 'archive'), false);
});
