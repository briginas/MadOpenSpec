import {test, type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {planPlanningRule} from '../src/planning-rule.ts';
import {skills7, skillDigest} from '../src/bmad7-setup.ts';
import {setupProject} from '../src/setup.ts';
import {snapshot} from './helpers/project.ts';

const ref = 'file:{project-root}/.mad-openspec/bmad-planning.md';
const rule = '.mad-openspec/bmad-planning.md';
const pm = '_bmad/custom/bmad-agent-pm.toml';
const po = '_bmad/custom/bmad-agent-po.user.toml';
const settings = {bmadVersion:'7.2.1',documentOutputLanguage:'English'} as const;
async function fixture(t: TestContext) {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(),'mad-setup7-')));
  t.after(()=>rm(root,{recursive:true,force:true}));
  return root;
}

test('planning retains the two records and agents, excluding delivery skills and checking nested assets',async t=>{
  const planning = skills7('planning');
  for (const id of ['bmod-method','bmod-core-tools','bmad','bmad-agent-po','bmad-agent-pm','bmad-facilitate'])
    assert.ok(planning.includes(id));
  assert.equal(planning.length,14);
  assert.equal(skills7('full').length,26);
  for (const id of ['bmad-build','bmad-build-auto','bmad-code-review']) {
    assert.ok(skills7('full').includes(id));
    assert.ok(!planning.includes(id));
  }
  const root = await fixture(t);
  await mkdir(path.join(root,'assets'));
  const empty = await skillDigest(root);
  await writeFile(path.join(root,'assets/template.md'),'document');
  assert.notEqual(await skillDigest(root),empty);
});

test('reject incomplete BMAD 7 output before publishing or starting OpenSpec',async t=>{
  const root = await fixture(t);
  const calls: string[] = [];
  const report = await setupProject(root,settings,{installers:{
    async bmad(stage) {
      calls.push('bmad');
      await mkdir(path.join(stage,'.agents/skills/bmod-core-tools'),{recursive:true});
      await writeFile(path.join(stage,'.agents/skills/bmod-core-tools/bmod.toml'),'[bmod]\nversion="7.0.0"');
      await mkdir(path.join(stage,'_bmad'));
    },
    async openspec() { calls.push('openspec'); }
  }});
  assert.equal(report.toolchain,'failed');
  assert.equal(report.steps[0].result,'failed');
  assert.deepEqual(calls,['bmad']);
  assert.deepEqual(Object.keys(await snapshot(root)),['.mad-openspec/setup-state.json']);
});

test('planning guidance preserves local facts and respects effective cross-skill attachments',async t=>{
  const root = await fixture(t);
  await mkdir(path.join(root,'_bmad/custom'),{recursive:true});
  await writeFile(path.join(root,pm),'[agent] # team\r\npersistent_facts = ["project"]\r\n');
  await writeFile(path.join(root,po),`agent.persistent_facts = ["personal", "${ref}"]\n`);
  const before = await snapshot(root);
  const plan = await planPlanningRule(root,'SETUP_CONFLICT',settings);
  assert.equal(plan.get(pm),before[pm].replace('["project"]',`["${ref}", "project"]`));
  assert.deepEqual([...plan.keys()],[rule,pm]);
  const effective = {'bmad-agent-pm':['project',ref],'bmad-agent-po':['personal',ref]};
  assert.deepEqual([...(await planPlanningRule(root,'UPDATE_CONFLICT',settings,effective)).keys()],[rule]);
  effective['bmad-agent-pm'].push(ref);
  await assert.rejects(planPlanningRule(root,'UPDATE_CONFLICT',settings,effective),/несколько раз/);
  assert.deepEqual(await snapshot(root),before);
  await mkdir(path.join(root,'.mad-openspec'));
  await writeFile(path.join(root,rule),'local changes');
  await assert.rejects(planPlanningRule(root,'SETUP_CONFLICT',settings),/Локальные изменения/);
});

test('PM and PO receive independent language settings and reconcile a stale PRD before proposing work',async t=>{
  const root = await fixture(t);
  await mkdir(path.join(root,'product/openspec/specs/yard'),{recursive:true});
  await writeFile(path.join(root,'product/openspec/specs/yard/spec.md'),'Benches may move within the yard.');
  await writeFile(path.join(root,'prd.md'),'Moving benches is deferred. Add rotation.');
  const before = await snapshot(root);
  const guidance = (await planPlanningRule(root,'SETUP_CONFLICT',settings)).get(rule)!;
  assert.match(guidance,/in "Russian".*tickets in "English"/);
  for (const phrase of ['settings.openspecRoot','before connection','accepted behavior','only outstanding work',
    'constraints in acceptance criteria','ask the user','without editing','bmad-facilitate','replanning'])
    assert.ok(guidance.includes(phrase),phrase);
  const other = await planPlanningRule(root,'SETUP_CONFLICT',{...settings,communicationLanguage:'French'});
  assert.match(other.get(rule)!,/in "French".*tickets in "English"/);
  const docs = await planPlanningRule(root,'SETUP_CONFLICT',{...settings,documentOutputLanguage:'German'});
  assert.match(docs.get(rule)!,/in "Russian".*tickets in "German"/);
  assert.deepEqual(await snapshot(root),before);
});
