import {execFile, execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import type {IncomingMessage, ServerResponse} from 'node:http';
import type {AddressInfo} from 'node:net';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import type {TestContext} from 'node:test';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {cliVersion as original} from '../../src/version.ts';
import {archiveIntegrity} from '../../scripts/release-evidence.ts';
import {syntheticArchive} from './release-qualification.ts';

const exec = promisify(execFile);
const checkout = fileURLToPath(new URL('../../', import.meta.url));
const skill = '.agents/skills/mad-openspec-release';
const script = skill + '/scripts/release-preparation.ts';
export const guide = 'skills/mad-openspec-guide/SKILL.md';
const fixtureFiles = [
  'package.json', 'package-lock.json', 'README.md', 'CHANGELOG.md', 'docs/usage.md',
  'src/version.ts', 'src/update.ts', 'scripts/inspection/selection.ts',
  'scripts/inspection/qualify.ts', 'scripts/inspection/README.md', 'skills', skill,
];

export function packument(published: Set<string>) {
  const versions = Object.fromEntries([...published].map(version => [version, {
    name: 'mad-openspec', version, dist: {integrity: archiveIntegrity(syntheticArchive)},
  }]));
  return {name: 'mad-openspec', versions};
}

export async function releaseCheckout(t: TestContext, extraFiles: string[] = [],
  serve?: (request: IncomingMessage, response: ServerResponse) => boolean) {
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'mad-release-test-')));
  t.after(() => rm(temp, {recursive: true, force: true}));
  const root = join(temp, 'checkout');
  await mkdir(root);
  const localGitEnv = execFileSync('git', ['rev-parse', '--local-env-vars'], {encoding: 'utf8'}).trim().split('\n');
  const env = {...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1'};
  for (const name of localGitEnv) delete (env as NodeJS.ProcessEnv)[name];
  const git = (...args: string[]) => execFileSync('git', args, {cwd: root, env, encoding: 'utf8'}).trimEnd();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Release Fixture');
  git('config', 'user.email', 'release@example.invalid');
  for (const file of [...fixtureFiles, ...extraFiles]) {
    await mkdir(dirname(join(root, file)), {recursive: true});
    await cp(join(checkout, file), join(root, file), {recursive: true});
  }
  const read = (file: string) => readFile(join(root, file), 'utf8');
  const put = (file: string, value: string) => writeFile(join(root, file), value);
  const currentGuide = await read(guide);
  const releasedGuide = currentGuide + '\nReleased fixture instructions.\n';
  const releasedHash = createHash('sha256').update(releasedGuide).digest('hex');
  await put(guide, releasedGuide);
  await put('staged.txt', 'original staged\n');
  await put('work.txt', 'original worktree\n');
  git('add', '.');
  git('commit', '-qm', 'Published fixture');
  git('tag', '-a', 'v' + original, '-m', 'Stable baseline');
  const remote = join(temp, 'origin.git');
  git('clone', '--quiet', '--bare', root, remote);
  git('remote', 'add', 'origin', remote);
  await put(guide, currentGuide);
  git('add', guide);
  git('commit', '-qm', 'fix: repair workflow after task completion');

  const published = new Set([original]);
  const server = createServer((request, response) => {
    if (serve?.(request, response)) return;
    if (request.url !== '/mad-openspec') {
      response.writeHead(404).end();
      return;
    }
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify(packument(published)));
  });
  await new Promise<void>(ready => server.listen(0, '127.0.0.1', ready));
  t.after(() => server.close());
  const endpoint = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const run = (file: string, args: string[], overrides: NodeJS.ProcessEnv = {}, cwd = root) =>
    exec(file, args, {
      cwd, env: {...env, npm_config_registry: endpoint, ...overrides},
      timeout: 30_000, maxBuffer: 2 * 1024 * 1024,
    });
  const node = async (args: string[], overrides: NodeJS.ProcessEnv = {}) => {
    const {stdout} = await run(process.execPath, args, overrides);
    return JSON.parse(stdout);
  };
  const call = (...args: string[]) => node([script, ...args]);
  const callSkill = (file: string, ...args: string[]) => node([skill + '/scripts/' + file, ...args]);
  const notes = join(temp, 'notes.md');
  await writeFile(notes, '- Restore workflow repairs after tasks are complete.\n');
  const plan = async (choice = 'patch', name = 'review.json') => {
    const inspection = await call('inspect', choice);
    return call('plan', choice, inspection.base, inspection.baseline.object, notes, join(temp, name));
  };
  return {root, git, remote, published, call, callSkill, node, run, endpoint, read, put, plan, releasedHash};
}
