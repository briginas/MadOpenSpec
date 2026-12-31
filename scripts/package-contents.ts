import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';

const version = '7.2.1';
const skills = ['guide','prepare','apply','close'].map(role => 'skills/mad-openspec-'+role+'/SKILL.md');
const required = [
  'dist/bin/mad-openspec.js', 'dist/assets/bmad-7.2.1.json', 'dist/assets/bmad7-graph.py',
  'dist/assets/bmad7-planning.md', 'dist/schemas/change-input.schema.json',
  'docs/usage.md', 'README.md', 'CHANGELOG.md', ...skills, ...skills.map(file=>'dist/'+file)
];

export function checkFiles(files: string[]) {
  for (const file of required) assert.ok(files.includes(file), 'Missing package file: '+file);
  for (const file of files) {
    assert.doesNotMatch(file, /^(?:dist\/)?(?:assets\/bmad-planning\.md|src\/(?:bmad-profile|bmad-migration|migrat[^/]*)\.js)$/);
    assert.doesNotMatch(file, /(?:^|\/)(?:mad-openspec-release|release-(?:preparation|qualification|approval|publication|installed|actions|evidence|candidate)(?:-[^/]+)?)(?:[/.]|$)/,
      'Repository-only release tooling in package: '+file);
    if (/^(?:dist\/)?skills\/mad-openspec-[^/]+\/SKILL\.md$/.test(file))
      assert.ok(required.includes(file), 'Unexpected managed skill: '+file);
  }
}

function checkPin(dependencies: Record<string,string>) {
  assert.equal(dependencies['bmad-method'],version);
  for (const spec of Object.values(dependencies)) assert.doesNotMatch(spec,/^npm:bmad-method(?:@|$)/);
}

export async function checkLockfile() {
  const lock = JSON.parse(await readFile(new URL('../package-lock.json',import.meta.url),'utf8'));
  const {version: packageVersion} = JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
  assert.equal(lock.version, packageVersion);
  assert.equal(lock.packages[''].version, packageVersion);
  checkPin(lock.packages[''].dependencies);
  const copies = Object.keys(lock.packages).filter(key =>
    key.endsWith('/bmad-method') || lock.packages[key].name === 'bmad-method');
  assert.deepEqual(copies,['node_modules/bmad-method']);
  assert.equal(lock.packages[copies[0]].version,version);
}

// Inspect package manifests on disk so an alias or a nested copy cannot hide behind npm deduplication.
export async function checkInstallation(modules: string) {
  const copies: string[] = [];
  async function visit(directory: string) {
    for (const entry of await readdir(directory,{withFileTypes:true})) {
      if (entry.name.startsWith('.')) continue;
      const folder = path.join(directory,entry.name);
      assert.ok(entry.isDirectory(), 'Expected a clean npm installation at '+folder);
      if (entry.name.startsWith('@')) {
        await visit(folder);
        continue;
      }
      const pkg = JSON.parse(await readFile(path.join(folder,'package.json'),'utf8'));
      if (pkg.name === 'bmad-method') {
        assert.equal(entry.name,'bmad-method','Aliased BMAD installer: '+folder);
        assert.equal(pkg.version,version,folder);
        copies.push(folder);
      }
      if ((await readdir(folder)).includes('node_modules')) await visit(path.join(folder,'node_modules'));
    }
  }
  await visit(modules);
  assert.equal(copies.length,1,'Expected a single BMAD Method installation: '+copies.join(', '));
  const root = path.join(modules,'mad-openspec');
  for (const file of ['package.json','dist/package.json']) {
    checkPin(JSON.parse(await readFile(path.join(root,file),'utf8')).dependencies);
  }
  const files = await readdir(root,{recursive:true});
  checkFiles(files.map(file=>file.split(path.sep).join('/')));
  for (const file of skills) {
    const source = await readFile(path.join(root,file),'utf8');
    assert.match(source,/ticket/i);
    assert.doesNotMatch(source,/--(?:story-file|epics|sprint-status|bmad-manifest)\b/);
    assert.equal(await readFile(path.join(root,'dist',file),'utf8'),source);
  }
}
