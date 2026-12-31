import {execFileSync} from 'node:child_process';
import {chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {release, tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectionProjectPin} from './selection.ts';
import {digest} from './session.ts';
import {checkFiles, checkLockfile} from '../package-contents.ts';

if (process.platform !== 'darwin') throw Error('Build the inspection package on macOS with clang and codesign.');
const info = JSON.parse(readFileSync('package.json', 'utf8'));
if (info.version !== inspectionProjectPin)
  throw Error(`Package version ${info.version} differs from inspection project pin ${inspectionProjectPin}.`);
await checkLockfile();
execFileSync(process.execPath, ['scripts/build.ts', '--inspection'], {stdio: 'inherit'});
const work = process.argv[2] ?? mkdtempSync(join(realpathSync(tmpdir()), 'inspect-'));
const stage = join(work, 'package');
const out = join(stage, 'dist/scripts/inspection');
mkdirSync(stage);
for (const name of ['package.json', 'dist', 'skills', 'schemas', 'docs', 'README.md', 'CHANGELOG.md', 'LICENSE'])
  cpSync(name, join(stage, name), {recursive: true});
delete info.scripts;
writeFileSync(join(stage, 'package.json'), JSON.stringify(info, null, 2) + '\n');
cpSync('test/fixtures/inspection/examples.json', join(out, 'examples.json'));
const exe = join(out, 'reader');
execFileSync('/usr/bin/clang', ['-O2', '-Wall', '-Wextra', '-Werror', 'scripts/inspection/reader.c', '-o', exe]);
chmodSync(exe, 0o755);
execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', exe]);
const pin = {kernel: release(), arch: process.arch, node: process.version, sha256: digest(readFileSync(exe))};
writeFileSync(exe + '.json', JSON.stringify(pin));
const bin = join(stage, 'dist/bin/mad-openspec.js');
writeFileSync(bin, "#!/usr/bin/env node\nimport '../scripts/inspection/release-cli.js';\n");
const [packed]: {filename: string; files: {path: string}[]}[] = JSON.parse(execFileSync(
  'npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', work], {
  cwd: stage,
  encoding: 'utf8',
}));
const files = packed.files.map(file => file.path);
checkFiles(files);
for (const name of ['reader', 'reader.json', 'release-cli.js', 'entry.js', 'inspect.js', 'launch.js', 'client.js', 'examples.json']) {
  if (!files.includes('dist/scripts/inspection/' + name)) throw Error('Missing inspection package file: ' + name);
}
const tarball = join(work, packed.filename);
console.log(JSON.stringify({tarball, reader: pin}));
