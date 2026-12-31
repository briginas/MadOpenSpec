import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, realpathSync, renameSync, symlinkSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {test, type TestContext} from 'node:test';
import {parse} from 'yaml';
import {releaseCheckout} from '../helpers/release-checkout.ts';
import {cliVersion, workflowUpgradeSources} from '../../src/version.ts';
import {archiveIntegrity, repo, releaseNotes, sha256Bytes} from '../../scripts/release-evidence.ts';

const version = cliVersion.replace(/\d+$/, n => String(Number(n) + 1));
const tag = 'v' + version;
const api = '/repos/' + repo;
const workflow = '.github/workflows/release.yml';
type Fixture = Awaited<ReturnType<typeof releaseCheckout>>;

async function executeJobs(f: Fixture, attempt: number, fail: string) {
  const parent = join(f.temp, 'job-' + attempt);
  const cwd = join(parent, 'source');
  mkdirSync(parent);
  f.git('clone', '--quiet', '--no-local', f.remote, cwd);
  const config = parse(readFileSync(join(cwd, workflow), 'utf8'));
  const jobs = config.jobs;
  assert.deepEqual(Object.keys(jobs), ['transfer', 'publish', 'release']);
  assert.deepEqual(jobs.publish.permissions, {'id-token': 'write'});
  assert.deepEqual(jobs.release.needs, ['transfer', 'publish']);
  assert.doesNotMatch(JSON.stringify(config), /ci\.yml|npm (test|run|install|ci)|workflow_dispatch/);
  const output = join(parent, 'outputs');
  const env = {
    GITHUB_REPOSITORY: repo, GITHUB_RUN_ATTEMPT: String(attempt), GITHUB_REF: 'refs/tags/' + tag,
    GITHUB_EVENT_NAME: 'push', GITHUB_SHA: f.git('rev-parse', 'HEAD'), GITHUB_OUTPUT: output, RUNNER_TEMP: parent,
  };
  const shell = (job: string, extra: NodeJS.ProcessEnv, dir = cwd) => {
    const commands = jobs[job].steps.filter((s: {run?: string; if?: string}) =>
      s.run && (job !== 'publish' || s.if === "needs.transfer.outputs.publish == '" + (attempt === 1) + "'"));
    assert.equal(commands.length, 1);
    return f.run('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', commands[0].run], {...env, ...extra}, dir);
  };
  await shell('transfer', {GH_TOKEN: 'synthetic'});
  const values = Object.fromEntries(readFileSync(output, 'utf8').trimEnd().split('\n').map(line => line.split(/=(.*)/, 2)));
  if (values.publish === 'true') {
    const dir = join(parent, 'release');
    mkdirSync(dir);
    renameSync(join(parent, 'package.tgz'), join(dir, 'package.tgz'));
    if (fail === 'artifact') writeFileSync(join(dir, 'package.tgz'), 'substitution');
    writeFileSync(join(dir, 'npm'), `#!/usr/bin/env node
      const {readFileSync} = await import('node:fs');
      const [cmd, file, ...args] = process.argv.slice(2);
      if (cmd !== 'publish' || args.join(' ') !== '--ignore-scripts --access public --registry=https://registry.npmjs.org')
        throw Error('Unexpected npm operation');
      const res = await fetch('https://registry.npmjs.org/simulate', {method:'POST', body:readFileSync(file)});
      if (!res.ok) throw Error('npm refused');
    `, {mode: 0o700});
    await shell('publish', {GH_TOKEN: '', PATH: dir + ':' + process.env.PATH,
      GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'url.' + f.remote + '.insteadOf',
      GIT_CONFIG_VALUE_0: 'https://github.com/briginas/MadOpenSpec.git',
      INTEGRITY: values.integrity, TAG_OBJECT: values.object}, dir);
  } else await shell('publish', {GH_TOKEN: ''});
  await shell('release', {GH_TOKEN: 'synthetic', TAG_OBJECT: values.object});
}

async function rehearsal(t: TestContext, failure = '', real = false) {
  const events: string[] = [];
  let archive: Buffer = Buffer.alloc(0);
  let draft = {id: 12, draft: true, name: tag, tag_name: tag, target_commitish: '', body: '',
    assets: [] as {id: number; name: string; state: string; size: number; digest: string}[]};
  const source = ['scripts', 'src', 'bin', 'assets', 'schemas', 'test', 'tsconfig.json', 'tsconfig.build.json',
    ...execFileSync('git', ['ls-files', '-z', '_bmad', '.agents/skills'], {encoding: 'utf8'}).split('\0')
      .filter(file => file && !file.includes('/mad-openspec-release/')),
    '.gitignore', 'LICENSE', 'docs', workflow];
  const f: Fixture = await releaseCheckout(t, real ? source : [workflow, 'scripts/release-workflow.ts'], (req, res) => {
    const path = req.url!.replace(api, '');
    const reply = (data: unknown, status = 200) => res.writeHead(status).end(JSON.stringify(data));
    if (path === '' || path === '/mad-openspec' || path.startsWith('/releases?')) return false;
    const handle = async () => {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const bytes = Buffer.concat(chunks);
      if (path === '/releases' && req.method === 'POST') {
        events.push('draft');
        Object.assign(draft, JSON.parse(bytes.toString()));
        assert.equal(draft.target_commitish, f.git('--git-dir=' + f.remote, 'rev-parse', 'main'));
        return reply(draft, 201);
      }
      if (path.startsWith('/releases/12/assets?name=')) {
        events.push('upload');
        if (failure === 'upload') return reply({}, 502);
        archive = bytes;
        const asset = {id: 13, name: path.split('=')[1], state: 'uploaded', size: bytes.length, digest: 'sha256:' + sha256Bytes(bytes)};
        draft.assets = [asset];
        return reply(asset, 201);
      }
      if (path === '/releases/12') {
        if (req.method === 'PATCH') {
          if (failure === 'github' && !events.includes('interrupted')) {
            events.push('interrupted');
            return reply({}, 500);
          }
          events.push('public');
          Object.assign(draft, JSON.parse(bytes.toString()));
        }
        return reply(draft);
      }
      if (path === '/releases/assets/13') {
        if (req.method === 'DELETE') {
          events.push('delete');
          draft.assets = [];
          return res.writeHead(204).end();
        }
        events.push('download');
        return res.end(failure === 'asset' ? Buffer.from('wrong archive') : archive);
      }
      if (path === '/simulate') {
        assert.deepEqual(bytes, archive);
        events.push('npm');
        if (failure === 'npm') return reply({}, 500);
        f.published.add(version);
        return reply({}, 201);
      }
      if (path === '/mad-openspec/' + version) {
        if (draft.draft === false) events.push('check npm');
        return f.published.has(version) ? reply({name: 'mad-openspec', version, dist: {integrity: archiveIntegrity(archive)}}) :
          reply({}, 404);
      }
      if (path.startsWith('/actions/workflows/release.yml/runs?')) {
        events.push('tag');
        assert.equal(f.git('--git-dir=' + f.remote, 'rev-parse', tag + '^{commit}'), draft.target_commitish);
        let conclusion = 'success';
        try { await executeJobs(f, 1, failure); }
        catch (error) {
          if (!['asset', 'artifact', 'npm', 'github'].includes(failure)) throw error;
          conclusion = 'failure';
        }
        const run = {id: 43, path: workflow, head_branch: tag, head_sha: draft.target_commitish, event: 'push',
          repository: {full_name: repo}, status: 'completed', conclusion};
        return reply({workflow_runs: [{...run, head_branch: 'other'}, run]});
      }
      if (path === '/actions/runs/43/jobs') return reply({jobs: [
        {name: 'publish', conclusion: f.published.has(version) ? 'success' : 'failure'},
        {name: 'release', conclusion: 'failure'},
      ]});
      if (path === '/releases/tags/' + tag) {
        assert.ok(!req.headers.authorization);
        events.push('check GitHub');
        return reply({...draft, prerelease: false});
      }
      throw Error('Unexpected request ' + path);
    };
    void handle().catch(error => {t.diagnostic(String(error)); reply({}, 500);});
    return true;
  });
  if (!real) {
    await f.put('scripts/inspection/build.ts', `
      import {execFileSync} from 'node:child_process';
      import {mkdirSync, copyFileSync, existsSync, readFileSync} from 'node:fs';
      if (process.env.FAIL === 'build') throw Error('compiler failure');
      if (readFileSync('staged.txt','utf8') !== 'original staged\\n' || existsSync('new.txt')) throw Error('dirty build');
      mkdirSync('package');
      copyFileSync('package.json', 'package/package.json');
      execFileSync('tar', ['-czf', process.argv[2] + '/mad-openspec-${version}.tgz', 'package/package.json']);
    `);
    await f.put('scripts/test.ts', `
      import {appendFileSync} from 'node:fs';
      if (process.env.FAIL === 'unit') throw Error('unit failure');
      if (process.env.FAIL === 'drift') appendFileSync('src/version.ts', '// drift');
      if (process.env.FAIL === 'head') {
        const {execFileSync} = await import('node:child_process');
        execFileSync('git', ['commit', '--allow-empty', '-qm', 'Another commit'], {cwd: ${JSON.stringify(f.root)}});
      }
      if (process.env.FAIL === 'overlap') appendFileSync(${JSON.stringify(join(f.root, 'CHANGELOG.md'))}, 'local edit');
    `);
    f.git('add', 'scripts');
    f.git('commit', '-qm', 'fix: fixture validation');
  }
  const release = () => f.release('patch', {FAIL: failure, npm_config_offline: 'true'});
  return {f, events, release, draft, archive: () => archive};
}

for (const failure of ['build', 'unit', 'drift', 'head', 'overlap', 'upload', 'asset', 'artifact', 'npm', 'github']) {
  test('release stops on ' + failure, async t => {
    const {f, events, release, draft} = await rehearsal(t, failure);
    const base = f.git('rev-parse', 'HEAD');
    const remote = '--git-dir=' + f.remote;
    const before = f.git(remote, 'show-ref');
    if (['build', 'unit', 'drift', 'head', 'overlap'].includes(failure)) {
      const causes: Record<string, RegExp> = {build: /Package build failed/, unit: /Unit tests failed/,
        drift: /Source changed in the validation snapshot/, head: /Source or stable baseline changed/,
        overlap: /Overlapping working tree/};
      await assert.rejects(release(), causes[failure]);
      assert.equal(f.git('rev-parse', failure === 'head' ? 'HEAD^' : 'HEAD'), base);
      assert.equal(JSON.parse(await f.read('package.json')).version, cliVersion);
      assert.equal(f.git(remote, 'show-ref'), before);
      assert.deepEqual(events, []);
      if (failure === 'overlap') assert.match(await f.read('CHANGELOG.md'), /local edit$/);
      return;
    }
    if (failure === 'upload') {
      await assert.rejects(release(), /upload archive.*HTTP 502/);
      assert.deepEqual(events, ['draft', 'upload']);
      assert.equal(f.git(remote, 'tag', '--list', tag), '');
      return;
    }
    await assert.rejects(release(), failure === 'github' ? /"npm".*failure at release/ : /failure at publish/);
    assert.equal(draft.draft, true);
    assert.equal(events.includes('public'), false);
    if (failure === 'github') {
      await executeJobs(f, 2, '');
      await executeJobs(f, 3, '');
      assert.deepEqual(events, ['draft', 'upload', 'tag', 'download', 'npm', 'delete', 'interrupted', 'public', 'check npm']);
      await assert.rejects(release(), /No release changes/);
    } else {
      assert.equal(events.includes('npm'), failure === 'npm');
      await assert.rejects(executeJobs(f, 2, ''), /Refusing another write/);
    }
  });
}

test('one invocation packages the real reader, runs units once and publishes the same archive', {
  skip: process.platform !== 'darwin',
}, async t => {
  const {f, events, release, draft, archive} = await rehearsal(t, '', true);
  await f.put('staged.txt', 'staged\n');
  f.git('add', 'staged.txt');
  await f.put('staged.txt', 'edited after staging\n');
  await f.put('work.txt', 'unstaged\n');
  await f.put('new.txt', 'untracked\n');
  const local = () => [f.git('status', '--porcelain'), f.git('diff', '--cached'), f.git('diff')];
  const before = local();
  const base = f.git('rev-parse', 'HEAD');
  const result = await release();
  assert.equal(result.stage, 'completion');
  assert.equal(result.version, version);
  assert.ok(result.npm.endsWith('/' + version) && result.github.endsWith('/' + tag));
  assert.deepEqual(events, ['draft', 'upload', 'tag', 'download', 'npm', 'delete', 'public', 'check npm', 'check GitHub']);
  assert.deepEqual(readFileSync(join(f.temp, 'steps'), 'utf8').trim().split('\n'),
    ['scripts/inspection/build.ts', 'scripts/build.ts', 'scripts/test.ts']);
  assert.deepEqual(local(), before);
  assert.equal(await f.read('new.txt'), 'untracked\n');
  assert.equal(f.git('rev-parse', 'HEAD^'), base);
  assert.equal(f.git('rev-parse', 'HEAD'), result.source);
  assert.equal(f.git('--git-dir=' + f.remote, 'branch', '--format=%(refname)'), 'refs/heads/main');
  assert.deepEqual(f.git('diff', '--name-only', base, 'HEAD').split('\n').sort(), [
    'package.json', 'package-lock.json', 'src/version.ts', 'src/update.ts', 'README.md', 'docs/usage.md',
    'scripts/inspection/README.md', 'scripts/inspection/selection.ts', 'scripts/inspection/qualify.ts', 'CHANGELOG.md',
  ].sort());
  const lock = JSON.parse(await f.read('package-lock.json'));
  assert.deepEqual([JSON.parse(await f.read('package.json')).version, lock.version, lock.packages[''].version], Array(3).fill(version));
  assert.ok((await f.read('src/version.ts')).includes([...workflowUpgradeSources, cliVersion].map(v => "'" + v + "'").join(', ')));
  assert.ok((await f.read('src/update.ts')).includes(f.releasedHash));
  assert.ok((await f.read('scripts/inspection/selection.ts')).includes("inspectionProjectPin = '" + version + "'"));
  assert.ok((await f.read('docs/usage.md')).includes('mad-openspec@' + version));
  assert.ok((await f.read('README.md')).includes('mad-openspec-' + version + '.tgz /absolute/path/to/' + cliVersion));
  assert.equal(draft.body, releaseNotes(await f.read('CHANGELOG.md'), version));
  assert.match(draft.body, /Restore workflow repairs/);
  const bytes = archive();
  const list = execFileSync('tar', ['-tzf', '-'], {input: bytes, encoding: 'utf8'});
  assert.doesNotMatch(list, /mad-openspec-release|scripts\/release-|qualification.md|approval.json/);
  const file = (name: string) => execFileSync('tar', ['-xzOf', '-', 'package/dist/scripts/inspection/' + name], {input: bytes});
  for (const name of ['launch.js', 'client.js', 'examples.json', 'release-cli.js']) assert.ok(file(name).length);
  assert.equal(JSON.parse(file('reader.json').toString()).sha256, sha256Bytes(file('reader')));
  // Independent development exercise after the release command has exited.
  execFileSync('tar', ['-xzf', '-', '-C', f.temp], {input: bytes});
  const dist = join(f.temp, 'package/dist');
  symlinkSync(realpathSync('node_modules'), join(f.temp, 'package/node_modules'), 'dir');
  execFileSync('/usr/bin/codesign', ['--verify', '--strict', join(dist, 'scripts/inspection/reader')]);
  const project = join(f.temp, 'empty');
  mkdirSync(project);
  const stdout = execFileSync(process.execPath, ['--no-addons', '--no-global-search-paths',
    join(dist, 'bin/mad-openspec.js'), 'inspect', '--root', project, '--json'],
    {cwd: dist, encoding: 'utf8', env: {LANG: 'C', LC_ALL: 'C'}});
  assert.equal(JSON.parse(stdout).availability, 'not-connected');
});
