import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {stat, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {checkInstallation, checkLockfile} from './package-contents.ts';
import {checkInstalledInspection} from './inspection/check-installation.ts';
import {snapshot} from '../test/helpers/project.ts';

const [, , consumer, readerSha256] = process.argv;
assert.ok(consumer && readerSha256, 'Usage: node scripts/check-package.ts <npm consumer directory> <approved reader SHA-256>');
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
await checkLockfile();
await checkInstallation(modules);
await checkInstalledInspection(consumer, readerSha256);
const help = run(consumer,['--help']);
for (const option of ['--initiative','--bmad-version <7.2.1>','--bmad-profile <planning|full>','0.5.1'])
  assert.ok(help.includes(option),option);
assert.doesNotMatch(help,/--(?:story-file|epics|sprint-status|bmad-manifest)\b/);
const guide = await readFile(path.join(installed,'docs/usage.md'),'utf8');
for (const example of ['mad-openspec@0.5.1','mad-openspec@'+version,'migrate --begin --dry-run',
  'migrate --finish --initiative','migrate --abort','connect --initiative','--bmad-profile full'])
  assert.ok(guide.includes(example), example);
const readme = await readFile(path.join(installed,'README.md'),'utf8');
const changelog = await readFile(path.join(installed,'CHANGELOG.md'),'utf8');
const notes = changelog.split(/^## /m).find(section=>section.startsWith('['+version+']'));
assert.ok(notes,'Missing release notes for '+version);
assert.match(help, /The CLI always uses English/);
assert.match(guide, /workflowState.*dependencyState.*issues\[\]\.code/);
assert.match(changelog, /scripts that match message text/);
assert.match(notes, /inspect/);
for (const doc of [guide,readme,notes]) {
  assert.ok(doc.includes('blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project'));
  assert.match(doc,/7\.2\.1/);
  assert.match(doc,/started (?:the migration|it|them)/);
  assert.match(doc,/migrated BMAD 7(?:\.2\.1)? projects/);
}
console.log('Verified mad-openspec@' + version + ' and packaged assets');

async function put(root: string, file: string, text: string) {
  const target = path.join(root,file);
  await mkdir(path.dirname(target),{recursive:true});
  await writeFile(target,text);
}

async function persistentFiles(root: string) {
  const files = await snapshot(root);
  return Promise.all(Object.keys(files).sort().map(async file =>
    [file,createHash('sha256').update(await readFile(path.join(root,file))).digest('hex'),
      (await stat(path.join(root,file),{bigint:true})).mtimeNs]));
}

async function setup(root: string, profile: 'planning' | 'full') {
  await mkdir(root);
  const full = profile === 'full';
  const chat = full ? 'Russian' : 'English';
  const docs = full ? 'German' : 'English';
  const args = full ? ['--bmad-version','7.2.1','--bmad-profile','full',
    '--communication-language',chat,'--document-output-language',docs] : [];
  const text = run(root,['setup','--dry-run',...args]);
  for (const setting of ['bmad-method@7.2.1','core-tools@7.2.1','method@7.2.1','['+profile+']',chat,docs])
    assert.ok(text.includes(setting),text);
  assert.ok(text.includes(`Conversation language: ${chat}, document language: ${docs}`));
  const preview = JSON.parse(run(root,['setup','--dry-run','--json',...args]));
  assert.equal(preview.toolchain,'planned');
  assert.deepEqual(await readdir(root),[]);
  const initial = JSON.parse(run(root,['setup','--json',...args]));
  const before = await persistentFiles(root);
  const repeat = JSON.parse(run(root,['setup','--json']));
  for (const report of [preview,initial,repeat]) {
    const bmad = report.steps[0];
    assert.deepEqual(report.issues,[]);
    assert.equal(bmad.id,'bmad');
    assert.equal(bmad.expected,'7.2.1');
    assert.equal(bmad.profile,profile);
    assert.equal(bmad.communicationLanguage,chat);
    assert.equal(bmad.documentOutputLanguage,docs);
    assert.equal(bmad.action,report === repeat ? 'skip' : 'install');
    assert.equal(bmad.installer,'bmad-method@7.2.1');
    assert.deepEqual(bmad.modules,{'core-tools':'7.2.1',method:'7.2.1'});
    if (report !== preview) {
      assert.equal(report.toolchain,'ready');
      assert.equal(bmad.actual,'7.2.1');
    }
  }
  assert.ok(repeat.steps.every((step: {action:string})=>step.action === 'skip'));
  const skills = await readdir(path.join(root,'.agents/skills'));
  for (const required of ['bmod-method','bmod-core-tools','bmad-agent-pm','bmad-agent-po'])
    assert.ok(skills.includes(required),required);
  assert.equal(skills.includes('bmad-build'),full);
  const rule = await readFile(path.join(root,'.mad-openspec/bmad-planning.md'),'utf8');
  assert.ok(rule.includes(`in "${chat}". Write BMAD documents and tickets in "${docs}"`));
  assert.ok(!(await readdir(path.join(root,'.mad-openspec'))).includes('config.json'));
  assert.deepEqual(await persistentFiles(root),before);
  const conflict = JSON.parse(run(root,['setup','--bmad-version','6.12.4','--json'],1));
  assert.equal(conflict.issues[0].code,'SETUP_CONFLICT');
  assert.match(conflict.issues[0].message, /BMAD 6 migration.*0\.5\.1/);
  assert.deepEqual(await persistentFiles(root),before);
  console.log('Verified BMAD 7.2.1 '+profile+' setup and repeat');
}

async function initiative(root: string) {
  const dir = '_bmad-output/initiative-demo';
  const epic = dir+'/tickets/epic-welcome';
  const source = epic+'/tickets/tickets.toml';
  const status = epic+'/tickets/story-item-1-plan.md';
  await put(root,dir+'/initiative-demo.md','---\ntype: initiative\ntitle: Demo\n---\n');
  await put(root,dir+'/tickets/tickets.toml','[[epic]]\nid=1\nslug="epic-welcome"\ntitle="Welcome"\n');
  await put(root,epic+'/epic-welcome.md','---\ntype: epic\ntitle: Welcome\nstatus: in-progress\n---\n');
  await put(root,source,'[[entry]]\nid=1\ntype="story"\ntitle="Show a greeting"\nafter=[]\n' +
    '[[entry]]\nid=2\ntype="story"\ntitle="Personalize the greeting"\nafter=[1]\n');
  await put(root,status,'---\nticket: 1\nstatus: ready-for-dev\n---\n');
  run(root,['connect','--initiative',dir]);
  return {source,status,done:/^status: done$/m};
}

async function story(root: string, fixture: {source:string; status:string; done:RegExp}) {
  const read = (file:string) => readFile(path.join(root,file),'utf8');
  const status = () => {
    const report = JSON.parse(run(root,['status','--json']));
    assert.deepEqual(report.issues,[]);
    assert.deepEqual(report.stories.map((row: {storyId:string}) => row.storyId), ['1.1','1.2']);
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

async function blockedJourney(root: string) {
  const fixture = await initiative(root);
  const read = (file: string) => readFile(path.join(root, file), 'utf8');
  const change = 'story-1-2';
  const dir = 'openspec/changes/'+change;
  const title = 'Personalize the greeting';
  const check = () => ['change','check','--story','1.2','--json'];
  const blocked = JSON.parse(run(root, check(), 1));
  assert.equal(blocked.dependencyState, 'blocked');
  assert.deepEqual(blocked.blockedBy[0].chain, ['1.2','1.1']);
  const before = await snapshot(root, '_bmad-output');
  await put(root, 'personal.json', JSON.stringify({
    schemaVersion:1, story:{id:'1.2',source:fixture.source}, title,
    why:'Visitors can supply a name.', references:[], tasks:['Проверить приветствие с именем и без него.'],
    capabilities:[{path:'personalization',purpose:'Personalize the greeting when a visitor supplies their name on startup.',
      requirements:[{operation:'ADDED',name:title,text:'The application SHALL greet a named visitor by name.',
        scenarios:[{name:'Named visitor',when:'Ada supplies her name',then:'the output is Hello Ada'}]}]}]
  }));
  const create = ['change','create','--story','1.2','--input','personal.json'];
  assert.match(run(root, create), /blocked/);
  await put(root, dir+'/design.md', '# Design\n\n## Decisions\n\nRead the first argument as the name.\n');
  const progress = run(root, ['change','progress','--story','1.2']);
  assert.match(progress, /^Story 1\.2 progress · 0 of 1 complete\n\n→ 1\.1 Проверить приветствие с именем и без него\.\n$/);
  const prepared = await snapshot(root, dir);
  assert.match(run(root, create), /blocked/);
  assert.deepEqual(await snapshot(root, dir), prepared);
  assert.deepEqual(await snapshot(root, '_bmad-output'), before);
  assert.deepEqual(JSON.parse(run(root, check(), 1)), blocked);

  await story(root, fixture);
  const ready = JSON.parse(run(root, check()));
  assert.equal(ready.storyId, '1.2');
  assert.equal(ready.dependencyState, 'ready');
  assert.deepEqual(ready.dependsOn, ['1.1']);
  assert.deepEqual(ready.blockedBy, []);
  assert.deepEqual(ready.issues, []);
  await put(root, 'hello.mjs', "console.log(['Hello', ...process.argv.slice(2,3)].join(' '));\n");
  for (const args of [[], ['Ada']]) {
    const sample = spawnSync(process.execPath, ['hello.mjs', ...args], {cwd:root,encoding:'utf8',timeout:5000});
    assert.equal(sample.status, 0, sample.stderr);
    assert.equal(sample.stdout, ['Hello', ...args].join(' ')+'\n');
  }
  await put(root, dir+'/tasks.md', (await read(dir+'/tasks.md')).replace('- [ ]','- [x]'));
  const close = ['change','close',change];
  assert.match(run(root, close), /^Closed story-1-2: /);
  const link = JSON.parse(await read('.mad-openspec/registry.json')).stories['1.2'];
  assert.equal(link.phase, 'closed');
  assert.equal(link.receipt.archive.path, link.archivePath);
  assert.equal(link.receipt.archive.specsUpdated, true);
  assert.deepEqual(link.receipt.tasks, {total:1,completed:1,remaining:0});
  assert.equal(JSON.parse(await read(link.archivePath+'/.mad-openspec-link.json')).inputHash, link.inputHash);
  const hash = async (file: string) => createHash('sha256').update(await readFile(path.join(root,file))).digest('hex');
  for (const [file, digest] of Object.entries(link.receipt.deltaHashes))
    assert.equal(await hash(path.join(link.archivePath,file)), digest, file);
  const spec = 'openspec/specs/personalization/spec.md';
  assert.equal(await hash(spec), link.receipt.mainSpecs[spec]);
  const row = JSON.parse(run(root, ['status','--json'])).stories.find((item: {storyId:string}) => item.storyId === '1.2');
  assert.equal(row.phase, 'closed');
  assert.equal(row.bmadStatus, 'done');
  assert.equal(row.ticket.index, fixture.source);
  assert.equal(path.dirname(row.ticket.plan), path.dirname(fixture.source));
  assert.equal(await read(row.ticket.plan), '---\nticket: 2\nstatus: done\n---\n');
  const closed = await snapshot(root);
  run(root, close);
  assert.deepEqual(await snapshot(root), closed);
  assert.deepEqual((await readdir(path.join(root,'openspec/changes/archive'))).filter(name=>name.endsWith(change)), [link.receipt.archive.archivedAs]);
}

const root = await realpath(await mkdtemp(path.join(os.tmpdir(),'mad-package-')));
try {
  const legacy = path.join(root,'legacy');
  await put(legacy,'_bmad/_config/manifest.yaml','installation: { version: 6.12.4 }\n');
  const before = await snapshot(legacy);
  for (const command of ['setup','update','connect','status']) {
    const report = JSON.parse(run(legacy,[command,'--json'],1));
    assert.equal(report.issues[0].code,'BMAD6_UNSUPPORTED');
    assert.match(report.issues[0].message,/0\.5\.1/);
  }
  assert.deepEqual(await snapshot(legacy),before);
  console.log('Verified read-only refusal of BMAD 6');
  const project = path.join(root,'project');
  await setup(project,'planning');
  await setup(path.join(root,'full'),'full');
  await blockedJourney(project);
  console.log('Verified BMAD 7.2.1 through closure');
} finally {
  await rm(root,{recursive:true,force:true});
}
