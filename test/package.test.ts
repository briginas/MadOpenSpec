import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {checkFiles, checkInstallation, checkLockfile} from '../scripts/package-contents.ts';
import {put} from './helpers/bmad7.ts';

test('the lockfile resolves one pinned BMAD Method installer',checkLockfile);

test('reject nested or aliased installers in the consumer tree',async t=>{
  const modules = await mkdtemp(path.join(os.tmpdir(),'mad-packages-'));
  t.after(()=>rm(modules,{recursive:true,force:true}));
  const pkg = JSON.stringify({name:'bmad-method',version:'7.2.1'});
  await put(modules,'bmad-method/package.json',pkg);
  await put(modules,'@example/parent/package.json','{"name":"@example/parent"}');
  const nested = '@example/parent/node_modules/bmad-method';
  await put(modules,nested+'/package.json',pkg);
  await assert.rejects(checkInstallation(modules),/single BMAD Method/);
  await rm(path.join(modules,nested),{recursive:true});
  await put(modules,'alias/package.json',pkg);
  await assert.rejects(checkInstallation(modules),/Aliased BMAD/);
});

test('reject missing and retired files in the packed archive',()=>{
  const files = ['dist/bin/mad-openspec.js','dist/assets/bmad-7.2.1.json','dist/assets/bmad7-graph.py',
    'dist/assets/bmad7-planning.md','dist/schemas/change-input.schema.json','docs/usage.md','README.md','CHANGELOG.md'];
  for (const role of ['guide','prepare','apply','close']) {
    for (const base of ['','dist/']) files.push(base+'skills/mad-openspec-'+role+'/SKILL.md');
  }
  checkFiles(files);
  for (const extra of ['dist/assets/bmad-planning.md','dist/src/bmad-profile.js','dist/src/bmad-migration.js'])
    assert.throws(()=>checkFiles([...files,extra]),assert.AssertionError);
  for (const extra of ['skills/mad-openspec-release/SKILL.md',
    'dist/.agents/skills/mad-openspec-release/scripts/release-preparation.ts',
    'dist/scripts/release-preparation-git.js', 'dist/scripts/release-candidate.js',
    'dist/scripts/release-qualification.js', 'dist/scripts/release-qualification-evidence.js'])
    assert.throws(()=>checkFiles([...files,extra]),/Repository-only release tooling/);
  assert.throws(()=>checkFiles([...files,'skills/mad-openspec-extra/SKILL.md']),/Unexpected managed skill/);
  assert.throws(()=>checkFiles(files.filter(f=>!f.endsWith('bmad7-graph.py'))),/Missing package file/);
});
