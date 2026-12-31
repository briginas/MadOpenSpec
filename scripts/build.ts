import {cp, mkdir, rm, chmod, readFile} from 'node:fs/promises';
import {openSkills} from '../src/openspec-skills.ts';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = new URL('../dist/', import.meta.url);
if (process.argv.includes('--package')) {
  const {inspectionProjectPin} = await import('./inspection/selection.ts');
  const {version} = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  if (version !== inspectionProjectPin)
    throw Error(`Package version ${version} differs from inspection project pin ${inspectionProjectPin}.`);
}
await rm(dist, {recursive: true, force: true});
const config = process.argv.includes('--inspection') ? 'scripts/inspection' : 'tsconfig.build.json';
const result = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', config], {cwd: root, stdio: 'inherit'});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
await mkdir(dist, {recursive: true});
for (const asset of ['package.json', 'schemas', 'skills', 'assets']) {
  await cp(new URL(`../${asset}`, import.meta.url), new URL(asset, dist), {
    recursive: true,
    filter: source => !source.endsWith('/.DS_Store')
  });
}
for (const name of openSkills) {
  const file = `.agents/skills/${name}/SKILL.md`;
  await cp(new URL(`../${file}`, import.meta.url), new URL(file, dist));
}
await chmod(new URL('bin/mad-openspec.js', dist), 0o755);
