import {execFileSync} from 'node:child_process';
import {chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {release, tmpdir} from 'node:os';
import {join} from 'node:path';
import {digest} from './session.ts';

if (process.platform !== 'darwin') throw Error('Build the candidate on a Mac.');
const work = mkdtempSync(join(realpathSync(tmpdir()), 'inspect-'));
const stage = join(work, 'package');
const out = join(stage, 'dist/scripts/inspection');
mkdirSync(stage);
for (const name of ['package.json', 'dist', 'skills', 'schemas', 'docs', 'README.md', 'CHANGELOG.md', 'LICENSE'])
  cpSync(name, join(stage, name), {recursive: true});
const info = JSON.parse(readFileSync('package.json', 'utf8'));
writeFileSync(join(stage, 'package.json'), JSON.stringify({...info, private: true, scripts: {}}));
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
const pin = {kernel: release(), arch: process.arch, sha256: digest(readFileSync(exe))};
writeFileSync(exe + '.json', JSON.stringify(pin));
const bin = join(stage, 'dist/bin/mad-openspec.js');
writeFileSync(
  bin,
  `#!/usr/bin/env node
const args=process.argv.slice(2);
if(args[0]==='inspect') {
  const started=performance.now();
  const {run}=await import('../scripts/inspection/entry.js');
  const result=await run(args.slice(1),async (root,deadline)=>{
    const {inspect}=await import('../scripts/inspection/inspect.js');
    return inspect(root,deadline);
  },started);
  if(result.json) process.stdout.write(result.json+'\\n');
  else process.stderr.write('Usage: mad-openspec inspect --root <absolute-project-directory> --json\\n');
  process.exitCode=result.exit;
} else {
  const {runCli}=await import('../src/cli.js');
  process.exitCode=await runCli(args);
}
`,
);
const archive = execFileSync('npm', ['pack', '--ignore-scripts', '--silent', '--pack-destination', work], {
  cwd: stage,
  encoding: 'utf8',
}).trim();
const tarball = join(work, archive);
console.log(JSON.stringify({tarball, sha256: digest(readFileSync(tarball)), reader: pin}));
