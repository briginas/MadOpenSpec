// Explicit network test. Run with node --test test/integration/setup7.test.ts.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, realpath, rm, stat, appendFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {makeInstallers} from '../../src/installers.ts';
import {setupProject} from '../../src/setup.ts';
import {resolvePlanning7} from '../../src/bmad7-setup.ts';
import {updateProject} from '../../src/update.ts';
import {snapshot} from '../helpers/project.ts';

const ref = 'file:{project-root}/.mad-openspec/bmad-planning.md';
async function files(root: string) {
  const data = await snapshot(root);
  return Promise.all(Object.keys(data).sort().map(async key =>
    [key,data[key],(await stat(path.join(root,key),{bigint:true})).mtimeNs] as const));
}

for (const profile of ['planning','full'] as const) {
  test(`BMAD 7 ${profile} verifies publication, recovery and local customizations`, async t => {
    const root = await realpath(await mkdtemp(path.join(os.tmpdir(),'mad setup7 проба ')));
    t.after(()=>rm(root,{recursive:true,force:true}));
    const file = (name:string)=>path.join(root,name);
    const options = profile === 'full'
      ? {bmadVersion:'7.2.1',bmadProfile:profile,communicationLanguage:'Russian',documentOutputLanguage:'German'} as const
      : {};
    async function checkRules() {
      const resolved = await resolvePlanning7(root);
      for (const agent of ['bmad-agent-pm','bmad-agent-po'])
        assert.equal(resolved[agent].filter(entry=>entry===ref).length,1,agent);
      return resolved;
    }
    await mkdir(file('.agents/skills/extra'),{recursive:true});
    await writeFile(file('.agents/skills/extra/SKILL.md'),'independent');
    await mkdir(file('_bmad-output/initiative-old'),{recursive:true});
    await writeFile(file('_bmad-output/initiative-old/tickets.toml'),'invalid and irrelevant');
    const before = await files(root);
    const preview = await setupProject(root,{...options,dryRun:true});
    assert.equal(preview.toolchain,'planned',JSON.stringify(preview.issues));
    assert.deepEqual(await files(root),before);
    const real = makeInstallers();
    const partial = await setupProject(root,options,{installers:{...real,async openspec(){throw Error('interrupted');}}});
    assert.equal(partial.steps[0]?.result,'completed',JSON.stringify(partial.issues));
    assert.equal(partial.steps[1].result,'failed');
    const confirmed = await files(root);
    const retry = await setupProject(root,{}, {installers:{...real,async bmad(){assert.fail('reinstalled');}}});
    assert.equal(retry.toolchain,'ready',JSON.stringify(retry.issues));
    assert.equal(retry.steps[0].profile,profile);
    assert.equal(retry.steps[0].action,'skip');
    const afterRetry = await files(root);
    // The final setup step adds PM and PO rules. Previously verified files must stay untouched.
    const byName = new Map(afterRetry.map(row=>[row[0],row]));
    for (const row of confirmed) {
      if (row[0] !== '.mad-openspec/setup-state.json') assert.deepEqual(byName.get(row[0]),row,row[0]);
    }
    for (const key of ['profile','expected','modules','communicationLanguage','documentOutputLanguage'] as const)
      assert.deepEqual(retry.steps[0][key],preview.steps[0][key],key);
    await checkRules();
    const installed = await snapshot(root);
    assert.equal(installed['.agents/skills/extra/SKILL.md'],'independent');
    assert.equal(installed['_bmad-output/initiative-old/tickets.toml'],'invalid and irrelevant');
    assert.equal('.agents/skills/bmad-build/SKILL.md' in installed,profile === 'full');
    assert.equal('.mad-openspec/config.json' in installed,false);
    assert.equal('.mad-openspec/registry.json' in installed,false);
    assert.match(installed['.mad-openspec/bmad-planning.md'],profile === 'full'
      ? /in "Russian".*tickets in "German"/ : /in "English".*tickets in "English"/);
    const pm = file('_bmad/custom/bmad-agent-pm.toml');
    const po = file('_bmad/custom/bmad-agent-po.toml');
    const rules = file('_bmad/custom/rules.toml');
    await writeFile(pm,'[agent] # team\npersistent_facts = ["team"]\n');
    await writeFile(rules,`[[rules]]\nmatch = ["bmad-agent-pm"]\n[rules.agent]\npersistent_facts = ["${ref}"]\n`);
    await writeFile(file('_bmad/custom/bmad-agent-po.user.toml'),'[agent]\npersistent_facts = ["personal"]\n');
    await writeFile(po,'[agent] # keep\n');
    await appendFile(file('openspec/config.yaml'),'\n# local language preferences\n');
    await writeFile(file('openspec/specs/accepted.md'),'accepted');
    const pending = await files(root);
    assert.deepEqual((await updateProject(root,true)).files,['_bmad/custom/bmad-agent-po.toml']);
    assert.deepEqual(await files(root),pending);
    await updateProject(root,false);
    assert.match(await readFile(po,'utf8'),/# keep\npersistent_facts/);
    const facts = await checkRules();
    assert.ok(facts['bmad-agent-pm'].includes('team'));
    assert.ok(facts['bmad-agent-po'].includes('personal'));
    const stable = await files(root);
    const repeat = await setupProject(root);
    assert.equal(repeat.toolchain,'ready',JSON.stringify(repeat.issues));
    assert.ok(repeat.steps.every(step=>step.action==='skip'));
    assert.deepEqual((await updateProject(root,false)).files,[]);
    assert.deepEqual(await checkRules(),facts);
    for (const conflict of [{communicationLanguage:'French'},
      {bmadProfile:profile === 'planning' ? 'full' : 'planning'}] as const)
      assert.equal((await setupProject(root,conflict)).toolchain,'blocked');
    assert.deepEqual(await files(root),stable);

    for (const [location,contents] of [
      ['.mad-openspec/bmad-planning.md','edited rule'],
      ['.agents/skills/mad-openspec-apply/SKILL.md','local edits'],
      ['_bmad/custom/ticketing-store-config.toml','[tickets]\nstore = "external"'],
      ['_bmad/custom/bmad-agent-pm.toml',`[agent]\npersistent_facts = ["${ref}"]`],
      ['_bmad/config.toml','[core]\n'],
      ['_bmad/method/scripts/tickets.py','broken'],
      ['.agents/skills/bmod-core-tools/bmod.toml','[bmod]\ncode="core-tools"\nversion="7.0.0"'],
      ['.agents/skills/bmad-agent-po/workflow.md','corrupt']
    ]) {
      const target = file(location);
      const old = await readFile(target).catch(()=>undefined);
      await writeFile(target,contents);
      const damaged = await files(root);
      assert.equal((await setupProject(root)).toolchain,'blocked',location);
      await assert.rejects(updateProject(root,false),location);
      assert.deepEqual(await files(root),damaged);
      if (old) await writeFile(target,old);
      else await rm(target);
    }
  });
}
