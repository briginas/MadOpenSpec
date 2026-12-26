import assert from 'node:assert/strict';
import {once} from 'node:events';
import {execFileSync} from 'node:child_process';
import {lstatSync, mkdtempSync, readFileSync, realpathSync, rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest} from './session.ts';
import type {launch as launchType} from './launch.ts';
import type {refresh as refreshType} from './client.ts';

const required = ['reader', 'reader.json', 'release-cli.js', 'entry.js', 'inspect.js', 'launch.js', 'client.js', 'examples.json'];

export async function checkInstalledInspection(consumer: string, readerSha256: string) {
  const cwd = realpathSync(consumer);
  const dist = join(cwd, 'node_modules/mad-openspec/dist');
  const directory = join(dist, 'scripts/inspection');
  for (const file of required) assert.ok(lstatSync(join(directory, file)).isFile(), file);
  const reader = join(directory, 'reader');
  const pin = JSON.parse(readFileSync(reader + '.json', 'utf8'));
  const st = lstatSync(reader);
  assert.equal(st.mode & 0o7777, 0o755);
  assert.equal(st.nlink, 1);
  assert.match(readerSha256, /^[a-f0-9]{64}$/);
  assert.equal(pin.sha256, readerSha256);
  assert.equal(digest(readFileSync(reader)), readerSha256);
  assert.match(pin.kernel, /^\d+\.\d+\.\d+$/);
  assert.match(pin.arch, /^(arm64|x64)$/);
  assert.match(pin.node, /^v\d+\.\d+\.\d+$/);
  const {launch}: {launch: typeof launchType} = await import(pathToFileURL(join(directory, 'launch.js')).href);
  const {refresh}: {refresh: typeof refreshType} = await import(pathToFileURL(join(directory, 'client.js')).href);
  const examples = JSON.parse(readFileSync(join(directory, 'examples.json'), 'utf8'));
  assert.equal(examples.length, 10);
  for (const {report, exit} of examples) {
    assert.equal(refresh('example', undefined, Buffer.from(JSON.stringify(report)), exit).state, report.availability);
  }

  if (process.platform === 'darwin') {
    execFileSync('/usr/bin/codesign', ['--verify', '--strict', reader]);
    console.log('Verified installed Mac reader, launcher and report examples.');
    return;
  }

  assert.equal(process.platform, 'linux');
  const target = mkdtempSync(join(realpathSync(tmpdir()), 'mad-openspec-unsupported-'));
  try {
    const child = launch({cwd, node: realpathSync(process.execPath), entry: join(dist, 'bin/mad-openspec.js')}, target);
    const chunks: Buffer[] = [];
    child.stdout.on('data', chunk => chunks.push(chunk));
    let stderr = '';
    child.stderr.on('data', chunk => {stderr += chunk;});
    const [exit] = await once(child, 'close');
    assert.equal(exit, 1);
    assert.equal(stderr, '');
    const bytes = Buffer.concat(chunks);
    const result = refresh(target, undefined, bytes, exit);
    assert.equal(result.state, 'unavailable');
    assert.deepEqual(result.issues?.map(issue => issue.code), ['UNSUPPORTED_PLATFORM']);
    const report = JSON.parse(bytes.toString('utf8'));
    assert.deepEqual([report.epics, report.stories], [[], []]);
    execFileSync(process.execPath, [join(dist, 'bin/mad-openspec.js'), '--help'], {cwd: target});
    console.log('Verified Linux refusal, ordinary help and installed inspection examples.');
  } finally {
    rmdirSync(target);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , consumer, readerSha256] = process.argv;
  await checkInstalledInspection(consumer, readerSha256);
}
