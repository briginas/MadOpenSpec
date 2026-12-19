import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {access, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {snapshot} from '../test/helpers/project.ts';

const consumer = process.argv[2];
assert.ok(consumer, 'Usage: node scripts/check-package.ts <npm consumer directory>');
const modules = path.join(await realpath(consumer), 'node_modules');
const installed = path.join(modules, 'mad-openspec');
const bin = path.join(modules, '.bin/mad-openspec');
const version = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version;

function run(cwd: string, args: string[], expected = 0) {
  const result = spawnSync(bin, args, {
    cwd, encoding:'utf8', timeout:300_000, maxBuffer:16*1024*1024,
    env:{...process.env, OPENSPEC_TELEMETRY:'0'}
  });
  if (result.error) throw result.error;
  assert.equal(result.status, expected, [args.join(' '),result.stderr,result.stdout].join('\n'));
  return result.stdout;
}

assert.equal(await realpath(installed), installed);
assert.equal(await realpath(bin), path.join(installed,'dist/bin/mad-openspec.js'));
assert.equal(run(consumer,['--version']).trim(), version);
const guide = await readFile(path.join(installed,'docs/usage.md'),'utf8');
for (const example of ['--bmad-version 6.12.4','7.2.1','migrate --begin --dry-run',
  'migrate --finish --initiative','migrate --abort']) assert.ok(guide.includes(example), example);
for (const asset of ['assets/bmad-7.2.1.json','assets/bmad7-planning.md','assets/bmad-planning.md',
  'schemas/change-input.schema.json','skills/mad-openspec-apply/SKILL.md']) {
  await access(path.join(installed,'dist',asset));
}
console.log('Verified mad-openspec@' + version + ' and packaged assets');

async function put(root: string, file: string, text: string) {
  const target = path.join(root,file);
  await mkdir(path.dirname(target),{recursive:true});
  await writeFile(target,text);
}

async function setup(root: string, selected: string, flags: string[]) {
  const preview = JSON.parse(run(root,['setup',...flags,'--dry-run','--json']));
  assert.equal(preview.toolchain,'planned');
  assert.deepEqual(await readdir(root),[]);
  const initial = JSON.parse(run(root,['setup',...flags,'--json']));
  const repeat = JSON.parse(run(root,['setup','--json']));
  for (const report of [preview,initial,repeat]) {
    const bmad = report.steps[0];
    assert.deepEqual(report.issues,[]);
    assert.equal(bmad.id,'bmad');
    assert.equal(bmad.expected,selected);
    assert.equal(bmad.profile,'planning');
    assert.equal(bmad.communicationLanguage,'English');
    assert.equal(bmad.documentOutputLanguage,'English');
    assert.equal(bmad.action,report === repeat ? 'skip' : 'install');
    if (selected === '7.2.1') {
      assert.equal(bmad.installer,'bmad-method@7.2.1');
      assert.deepEqual(bmad.modules,{'core-tools':'7.2.1',method:'7.2.1'});
    }
    if (report !== preview) {
      assert.equal(report.toolchain,'ready');
      assert.equal(bmad.actual,selected);
    }
  }
  assert.ok(repeat.steps.every((step: {action:string})=>step.action === 'skip'));
  assert.ok(!(await readdir(path.join(root,'.mad-openspec'))).includes('config.json'));
  const before = await snapshot(root);
  const other = selected === '7.2.1' ? '6.12.4' : '7.2.1';
  const conflict = JSON.parse(run(root,['setup','--bmad-version',other,'--json'],1));
  assert.equal(conflict.issues[0].code,'SETUP_CONFLICT');
  assert.deepEqual(await snapshot(root),before);
}

async function backlog(root: string) {
  const source = 'planning/epics.md';
  const status = 'planning/sprint-status.yaml';
  await put(root,source,'# Epics\n\n## Epic 1: Welcome\n\n### Story 1.1: Show a greeting\n\n**Dependencies:** none\n');
  await put(root,status,'development_status:\n  epic-1: in-progress\n  1-1-show-a-greeting: ready-for-dev\n');
  run(root,['connect','--epics',source,'--sprint-status',status]);
  return {source,status,done:/^  1-1-show-a-greeting: done$/m};
}

async function initiative(root: string) {
  const dir = '_bmad-output/initiative-demo';
  const epic = dir+'/tickets/epic-welcome';
  const source = epic+'/tickets/tickets.toml';
  const status = epic+'/tickets/story-item-1-plan.md';
  await put(root,dir+'/initiative-demo.md','---\ntype: initiative\ntitle: Demo\n---\n');
  await put(root,dir+'/tickets/tickets.toml','[[epic]]\nid=1\nslug="epic-welcome"\ntitle="Welcome"\n');
  await put(root,epic+'/epic-welcome.md','---\ntype: epic\ntitle: Welcome\nstatus: in-progress\n---\n');
  await put(root,source,'[[entry]]\nid=1\ntype="story"\ntitle="Show a greeting"\nafter=[]\n');
  await put(root,status,'---\nticket: 1\nstatus: ready-for-dev\n---\n');
  run(root,['connect','--initiative',dir]);
  return {source,status,done:/^status: done$/m};
}

async function story(root: string, fixture: {source:string; status:string; done:RegExp}) {
  const read = (file:string) => readFile(path.join(root,file),'utf8');
  const status = () => {
    const report = JSON.parse(run(root,['status','--json']));
    assert.deepEqual(report.issues,[]);
    assert.equal(report.stories.length,1);
    assert.equal(report.stories[0].storyId,'1.1');
    return report.stories[0];
  };
  const change = 'story-1-1';
  const dir = 'openspec/changes/'+change;
  const title = 'Show a greeting';
  await put(root,'input.json',JSON.stringify({
    schemaVersion:1,story:{id:'1.1',source:fixture.source},title,
    why:'Visitors need a welcome message.',references:[],tasks:['Print Hello and check the output.'],
    capabilities:[{path:'greeting',purpose:'Display a welcome message when a visitor runs the application.',
      requirements:[{operation:'ADDED',name:title,text:'The application SHALL print Hello on startup.',
        scenarios:[{name:'Start',when:'a visitor starts the application',then:'the output is Hello'}]}]}]
  }));
  run(root,['change','create','--story','1.1','--input','input.json']);
  await put(root,dir+'/design.md','# Design\n\n## Decisions\n\nPrint a single line on startup.\n');
  const prepared = status();
  assert.equal(prepared.changeId,change);
  assert.equal(prepared.workflowState,'prepared');

  // Model the agent applying the pre-approved sample after a fresh readiness check.
  const check = JSON.parse(run(root,['change','check','--story','1.1','--json']));
  assert.equal(check.storyId,'1.1');
  assert.equal(check.dependencyState,'ready');
  await put(root,'hello.mjs',"console.log('Hello');\n");
  const sample = spawnSync(process.execPath,['hello.mjs'],{cwd:root,encoding:'utf8',timeout:5000});
  assert.equal(sample.status,0,sample.stderr);
  assert.equal(sample.stdout,'Hello\n');
  const tasks = dir+'/tasks.md';
  await put(root,tasks,(await read(tasks)).replace('- [ ]','- [x]'));
  assert.equal(status().workflowState,'tasks-complete');
  run(root,['change','close',change]);

  const closed = status();
  assert.equal(closed.phase,'closed');
  assert.equal(closed.workflowState,'done');
  assert.equal(closed.bmadStatus,'done');
  assert.match(await read(fixture.status),fixture.done);
  const link = JSON.parse(await read('.mad-openspec/registry.json')).stories['1.1'];
  assert.equal(link.receipt.archive.path,closed.archivePath);
  assert.equal(link.receipt.archive.specsUpdated,true);
  assert.equal(link.receipt.tasks.completed,1);
  assert.equal(JSON.parse(await read(closed.archivePath+'/.mad-openspec-link.json')).changeId,change);
  const spec = 'openspec/specs/greeting/spec.md';
  const main = await read(spec);
  assert.match(main,/### Requirement: Show a greeting/);
  assert.equal(link.receipt.mainSpecs[spec],createHash('sha256').update(main).digest('hex'));
}

async function exercise(selected: string, flags: string[], connect: typeof initiative) {
  console.log('Checking BMAD '+selected);
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(),'mad-package-')));
  try {
    await setup(root,selected,flags);
    await story(root,await connect(root));
    console.log('Verified BMAD '+selected+' through closure');
  } finally {
    await rm(root,{recursive:true,force:true});
  }
}

await exercise('6.12.4',['--bmad-version','6.12.4'],backlog);
await exercise('7.2.1',[],initiative);
