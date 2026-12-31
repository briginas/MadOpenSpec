import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {release, tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectionProjectPin} from './selection.ts';
import {digest} from './session.ts';
import {checkFiles, checkLockfile} from '../package-contents.ts';

if (process.platform !== 'darwin') throw Error('Build the release candidate on the qualification Mac.');
const git = (...args: string[]) => execFileSync('git', args, {encoding: 'utf8'}).trim();
if (git('status', '--porcelain', '--untracked-files=all')) throw Error('Commit the release source before packing.');
const source = git('rev-parse', 'HEAD');
const info = JSON.parse(readFileSync('package.json', 'utf8'));
if (info.version !== inspectionProjectPin)
  throw Error(`Package version ${info.version} differs from inspection project pin ${inspectionProjectPin}.`);
await checkLockfile();
execFileSync(process.execPath, ['scripts/build.ts'], {stdio: 'inherit'});
const work = mkdtempSync(join(realpathSync(tmpdir()), 'inspect-'));
const stage = join(work, 'package');
const out = join(stage, 'dist/scripts/inspection');
mkdirSync(stage);
for (const name of ['package.json', 'dist', 'skills', 'schemas', 'docs', 'README.md', 'CHANGELOG.md', 'LICENSE'])
  cpSync(name, join(stage, name), {recursive: true});
delete info.scripts;
writeFileSync(join(stage, 'package.json'), JSON.stringify(info, null, 2) + '\n');
execFileSync(
  process.execPath,
  ['node_modules/typescript/bin/tsc', '-p', 'scripts/inspection', '--outDir', join(stage, 'dist')],
  {stdio: 'inherit'},
);
cpSync('test/fixtures/inspection/examples.json', join(out, 'examples.json'));
const exe = join(out, 'reader');
execFileSync('/usr/bin/clang', ['-O2', '-Wall', '-Wextra', '-Werror', 'scripts/inspection/reader.c', '-o', exe]);
chmodSync(exe, 0o755);
execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', exe]);
execFileSync('/usr/bin/codesign', ['--verify', '--strict', exe]);
const pin = {kernel: release(), arch: process.arch, node: process.version, sha256: digest(readFileSync(exe))};
writeFileSync(exe + '.json', JSON.stringify(pin));
const bin = join(stage, 'dist/bin/mad-openspec.js');
writeFileSync(bin, "#!/usr/bin/env node\nimport '../scripts/inspection/release-cli.js';\n");
const [packed]: {filename: string; files: {path: string}[]}[] = JSON.parse(execFileSync(
  'npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', work], {
  cwd: stage,
  encoding: 'utf8',
}));
checkFiles(packed.files.map(file => file.path));
const tarball = join(work, packed.filename);
const bytes = readFileSync(tarball);
const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
const tool = (file: string, ...args: string[]) => execFileSync(file, args, {encoding: 'utf8'}).trim();
const provenance = {
  source,
  version: info.version,
  inspectionPin: inspectionProjectPin,
  builtAt: new Date().toISOString(),
  integrity,
  sha256: digest(bytes),
  reader: {...pin, mode: '0755', signing: 'ad hoc', source: digest(readFileSync('scripts/inspection/reader.c'))},
  lockfile: digest(readFileSync('package-lock.json')),
  macOS: tool('/usr/bin/sw_vers'),
  clang: tool('/usr/bin/clang', '--version'),
  npm: tool('npm', '--version'),
};
const record = join(work, 'provenance.json');
writeFileSync(record, JSON.stringify(provenance, null, 2) + '\n');
console.log(JSON.stringify({tarball, record, ...provenance}));
