import {test} from 'node:test';
import assert from 'node:assert/strict';
import {symlink, access, mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {makeProjectFixture} from './helpers/project.ts';
import {fixture,tree,put} from './helpers/bmad7.ts';
import {connectProject} from '../src/connect.ts';
import {methodManifest} from '../src/bmad7-install.ts';
const project = await import('../src/project.ts');

test('symlink-escape-is-rejected', async t => {
  const {root} = await makeProjectFixture(t);
  const {root: outside} = await makeProjectFixture(t);
  await symlink(outside, path.join(root, 'escape'));
  assert.equal(typeof project.assertWritablePath, 'function');
  await assert.rejects(project.assertWritablePath(root, 'escape/new/deep.txt'), {code: 'UNSAFE_PATH'});
  await assert.rejects(project.assertWritablePath(root, '../outside'), {code: 'UNSAFE_PATH'});
  await assert.rejects(access(path.join(outside, 'new')));
});
test('unicode-project-path', async t => {
  const {root} = await makeProjectFixture(t, {prefix: 'Мой проект ; $ -'});
  assert.equal(typeof project.assertWritablePath, 'function');
  assert.equal(await project.assertWritablePath(root, 'новые файлы/данные.json'), path.join(root, 'новые файлы/данные.json'));
});
test('load-config-rejects-corruption-and-unsupported-shape', async t => {
  const {root} = await makeProjectFixture(t);
  await mkdir(path.join(root, '.mad-openspec'));
  await writeFile(path.join(root, '.mad-openspec/config.json'), '{}');
  assert.equal(typeof project.loadConfig, 'function');
  await assert.rejects(project.loadConfig(root), {code: 'INVALID_CONFIG'});
});

test('loading a connected project rechecks the pinned Method installation and repository store', async t => {
  const f = await fixture(t);
  await tree(f.root);
  const {root,config} = await connectProject(f.root,{},f);
  assert.deepEqual(await project.loadProject(root,f.openspec),{root,config});
  await put(root,'_bmad/custom/ticketing-store-config.toml','[tickets]\nstore="jira"');
  await assert.rejects(project.loadProject(root,f.openspec),{code:'UNSUPPORTED_STORE'});
  await put(root,methodManifest,'[bmod]\ncode="method"\nversion="7.0.0"');
  await assert.rejects(project.loadProject(root,f.openspec),{code:'UNSUPPORTED_VERSION'});
});

test('project loading rejects document connections and mixed schemas', async t => {
  const {root,paths} = await makeProjectFixture(t);
  const openspec = {root:'.',version:'2.1.1',schema:'spec-driven'};
  for (const [schemaVersion,bmad] of [
    [2,{...paths,version:'6.12.4'}],
    [3,{...paths,version:'7.2.1',manifest:methodManifest,initiative:'out/initiative-demo'}]
  ]) {
    await put(root,'.mad-openspec/config.json',JSON.stringify({schemaVersion,bmad,openspec}));
    await assert.rejects(project.readProjectConfig(root),{code:'INVALID_CONFIG'});
  }
});
