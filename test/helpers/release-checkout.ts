import {execFile, execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import type {IncomingMessage, ServerResponse} from 'node:http';
import type {AddressInfo} from 'node:net';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import type {TestContext} from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {cliVersion as original} from '../../src/version.ts';
import {repo} from '../../scripts/release-evidence.ts';

const checkout = fileURLToPath(new URL('../../', import.meta.url));
const skill = '.agents/skills/mad-openspec-release';
const script = skill + '/scripts/release-preparation.ts';
const guide = 'skills/mad-openspec-guide/SKILL.md';
const fixtureFiles = [
  'package.json', 'package-lock.json', 'README.md', 'CHANGELOG.md', 'docs/usage.md',
  'src/version.ts', 'src/update.ts', 'scripts/inspection/selection.ts', 'scripts/release-evidence.ts',
  'scripts/inspection/qualify.ts', 'scripts/inspection/README.md', 'skills', skill,
];

export async function releaseCheckout(t: TestContext, extraFiles: string[] = [],
  serve?: (request: IncomingMessage, response: ServerResponse) => boolean) {
  const temp = await realpath(await mkdtemp(join(tmpdir(), 'mad-release-test-')));
  t.after(() => rm(temp, {recursive: true, force: true}));
  const root = join(temp, 'checkout');
  const remote = join(temp, 'origin.git');
  await mkdir(root);
  const env: NodeJS.ProcessEnv = {...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
    GH_TOKEN: 'synthetic', GIT_ALLOW_PROTOCOL: 'file'};
  for (const name of execFileSync('git', ['rev-parse', '--local-env-vars'], {encoding: 'utf8'}).trim().split('\n'))
    delete env[name];
  delete env.NODE_TEST_CONTEXT;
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
  const publication = skill + '/scripts/release-publication.ts';
  await put(publication, (await read(publication)).replace("const allowed = [", 'const allowed = [' +
    JSON.stringify(remote.slice(0, -4)) + ', '));
  const currentGuide = await read(guide);
  const releasedGuide = currentGuide + '\nReleased fixture instructions.\n';
  const releasedHash = createHash('sha256').update(releasedGuide).digest('hex');
  await put(guide, releasedGuide);
  await put('staged.txt', 'original staged\n');
  await put('work.txt', 'original worktree\n');
  git('add', '.');
  git('commit', '-qm', 'Published fixture');
  git('tag', '-a', 'v' + original, '-m', 'Stable baseline');
  git('clone', '--quiet', '--no-local', '--bare', root, remote);
  git('remote', 'add', 'origin', remote);
  await put(guide, currentGuide);
  git('add', guide);
  git('commit', '-qm', 'fix: repair workflow after task completion');

  const published = new Set([original]);
  const server = createServer((request, response) => {
    if (serve?.(request, response)) return;
    if (request.url === '/repos/' + repo)
      return response.end(JSON.stringify({full_name: repo, private: false, permissions: {push: true}}));
    if (request.url?.startsWith('/repos/' + repo + '/releases?')) return response.end('[]');
    if (request.url !== '/mad-openspec') return response.writeHead(404).end();
    const versions = Object.fromEntries([...published].map(version => [version, {version}]));
    response.end(JSON.stringify({name: 'mad-openspec', versions}));
  });
  await new Promise<void>(ready => server.listen(0, '127.0.0.1', ready));
  t.after(() => server.close());
  const endpoint = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const shim = join(temp, 'local.mjs');
  await writeFile(shim, `
    import {appendFileSync} from 'node:fs';
    for (const step of ['scripts/inspection/build.ts', 'scripts/test.ts', 'scripts/build.ts']) {
      if (process.argv[1]?.endsWith('/source/' + step)) appendFileSync(${JSON.stringify(join(temp,'steps'))}, step + '\\n');
    }
    const local = globalThis.fetch;
    globalThis.fetch = (input, options) => {
      const url = new URL(input);
      if (!['api.github.com','uploads.github.com','registry.npmjs.org'].includes(url.hostname))
        throw Error('Unexpected request ' + url);
      return local('${endpoint}' + url.pathname + url.search, options);
    };
  `);
  const run = (file: string, args: string[], overrides: NodeJS.ProcessEnv = {}, cwd = root, input = '') =>
    new Promise<string>((resolve, reject) => {
      const child = execFile(file, args, {
        cwd, env: {...env, NODE_OPTIONS: '--import=' + pathToFileURL(shim).href, ...overrides},
        timeout: args[1] === 'run' ? 600_000 : 60_000, maxBuffer: 8 * 1024 * 1024,
      }, (error, stdout, stderr) => {
        if (error) reject(Error(stderr || error.message));
        else resolve(stdout);
      });
      child.stdin!.end(input);
    });
  const call = async (...args: string[]) => JSON.parse(await run(process.execPath, [script, ...args]));
  const release = async (choice = 'patch', overrides = {}, notes = '- Restore workflow repairs after tasks are complete.') => {
    const {base, baseline} = await call('inspect');
    return JSON.parse(await run(process.execPath, [script, 'run', choice, base, baseline.object], overrides, root, notes));
  };
  return {temp, root, git, remote, published, call, run, endpoint, read, put, release, releasedHash};
}
