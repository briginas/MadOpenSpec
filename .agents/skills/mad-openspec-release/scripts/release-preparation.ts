import {closeSync, copyFileSync, fsyncSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, sep} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {git, head, indexPath, patch, repository, root} from './release-preparation-git.ts';
import type {GitWorkspace} from './release-preparation-git.ts';
import {inspect} from './release-preparation-versions.ts';
import {githubApi, githubToken} from '../../../../scripts/release-evidence.ts';
import {checkOrigin, complete, follow, preflight, publish, type Progress} from './release-publication.ts';
import {versionEdits} from './release-preparation-edits.ts';

type Evidence = Awaited<ReturnType<typeof inspect>>;
type Entry = {file: string; mode: string; oid: string; before: string; after: string};
function treeEntries(base: string, version: string, baseline: Evidence['baseline'], notes: string, date: string) {
  const edits = versionEdits({base, version, baseline}, notes, date);
  return Array.from(edits, ([file, content]): Entry => {
    const line = git(['ls-tree', '--full-tree', base, '--', file]).stdout;
    const match = /^(100644|100755) blob ([a-f0-9]+)\t([^\n]+)\n$/.exec(line);
    if (!match || match[3] !== file || git(['hash-object', '--stdin'], content.before).stdout.trim() !== match[2])
      throw Error('Cannot verify a tracked regular source file: ' + file);
    return {file, mode: match[1], oid: match[2], ...content};
  });
}

function updateEntries(workspace: GitWorkspace, entries: Entry[]) {
  const inputs = entries.map(({file, mode, after}) => {
    const oid = git(['hash-object', '-w', '--stdin'], after, workspace).stdout.trim();
    return mode + ' ' + oid + '\t' + file + '\0';
  });
  git(['-c', 'core.splitIndex=false', 'update-index', '-z', '--index-info'], inputs.join(''), workspace);
}

function writeTree(base: string, entries: Entry[], workspace: GitWorkspace) {
  git(['read-tree', base], undefined, workspace);
  updateEntries(workspace, entries);
  return git(['write-tree'], undefined, workspace).stdout.trim();
}

function expectedHead(expected: {base: string; branch: string}) {
  const actual = head();
  if (actual.base !== expected.base || actual.branch !== expected.branch)
    throw Error('Source branch or base commit changed.');
}

function verifyPaths(entries: Entry[], prepared: boolean, committed = false) {
  const index = git(['ls-files', '-v', '--stage', '-z', '--', ...entries.map(entry => entry.file)])
    .stdout.split('\0').filter(Boolean);
  if (index.length !== entries.length) throw Error('Overlapping or unmerged release entries in the index.');
  const indexed = new Set(index);
  for (const {file, mode, oid, before, after} of entries) {
    const expected = committed ? git(['hash-object', '--stdin'], after).stdout.trim() : oid;
    if (!indexed.has('H ' + mode + ' ' + expected + ' 0\t' + file))
      throw Error('Overlapping or uncertain index entry: ' + file);
    const target = join(root, file);
    const stat = lstatSync(target);
    if (!stat.isFile() || stat.nlink !== 1 || realpathSync(target) !== target ||
        Boolean(stat.mode & 0o100) !== (mode === '100755') ||
        !readFileSync(target).equals(Buffer.from(prepared ? after : before)))
      throw Error('Overlapping working tree changes or uncertain ownership: ' + file);
  }
}

function withIndexLock<T>(run: (index: string, fd: number, install: () => void) => T) {
  const index = indexPath();
  const lock = index + '.lock';
  const fd = openSync(lock, 'wx', lstatSync(index).mode & 0o777);
  let installed = false;
  try {
    return run(index, fd, () => {
      renameSync(lock, index);
      installed = true;
    });
  }
  finally {
    closeSync(fd);
    if (!installed) rmSync(lock, {force: true});
  }
}

function snapshot(evidence: Evidence, notes: string, work: string) {
  const {base, baseline, version} = evidence;
  if (!version) throw Error('Missing target version.');
  const entries = treeEntries(base, version, baseline, notes, new Date().toISOString().slice(0, 10));
  expectedHead(evidence);
  verifyPaths(entries, false);
  const workspace = {index: join(work, 'tree-index'), objects: join(work, 'objects')};
  const cwd = join(work, 'source');
  mkdirSync(workspace.objects);
  mkdirSync(cwd);
  const tree = writeTree(base, entries, workspace);
  git(['diff-tree', '-r', '--check', base, tree], undefined, workspace);
  const diff = patch(base, tree, workspace);
  git(['checkout-index', '--all', '--prefix=' + cwd + sep], undefined, workspace);
  return {base, branch: evidence.branch, version, entries, tree, diff, cwd, workspace};
}

type Snapshot = ReturnType<typeof snapshot>;

async function validate(prepared: Snapshot, work: string) {
  const {cwd, workspace, version} = prepared;
  const env = {...process.env, OPENSPEC_TELEMETRY: '0'};
  for (const key of ['GH_TOKEN', 'GITHUB_TOKEN', 'NODE_AUTH_TOKEN', 'NPM_TOKEN']) delete (env as NodeJS.ProcessEnv)[key];
  async function run(step: string, command: string, args: string[]) {
    try {
      const child = spawn(command, args, {cwd, env, stdio: ['ignore', 2, 2], timeout: 900_000});
      const [code, signal] = await once(child, 'close');
      if (code !== 0) throw Error(command + ' exited with ' + (signal ?? code));
    } catch (error) {
      throw Error(step + ' failed: ' + (error as Error).message);
    }
  }
  await run('Build dependencies', 'npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev']);
  await run('Package build', process.execPath, ['scripts/inspection/build.ts', work]);
  const archive = readFileSync(join(work, 'mad-openspec-' + version + '.tgz'));
  await run('Unit tests', process.execPath, ['scripts/test.ts']);
  // Rehash tracked files only. Generated dist and dependencies are outside the commit.
  git(['--work-tree=' + cwd, 'add', '-u', '--', '.'], undefined, workspace);
  if (git(['write-tree'], undefined, workspace).stdout.trim() !== prepared.tree)
    throw Error('Source changed in the validation snapshot.');
  return archive;
}

function commitRelease(prepared: Snapshot, work: string) {
  const {entries, base, tree, diff, version, branch} = prepared;
  return withIndexLock((index, fd, install) => {
    expectedHead(prepared);
    verifyPaths(entries, false);
    if (writeTree(base, entries, {index: join(work, 'commit-index')}) !== tree || patch(base, tree) !== diff)
      throw Error('Release edits differ from the validated tree.');
    const copy = join(work, 'checkout-index');
    copyFileSync(index, copy);
    updateEntries({index: copy}, entries);
    writeFileSync(fd, readFileSync(copy));
    fsyncSync(fd);
    git(['apply', '--whitespace=error-all', '--check', '-'], diff);
    expectedHead(prepared);
    verifyPaths(entries, false);
    git(['apply', '--whitespace=error-all', '-'], diff);
    verifyPaths(entries, true);
    const commit = git(['commit-tree', tree, '-p', base, '-m', 'chore: prepare MadOpenSpec ' + version]).stdout.trim();
    expectedHead(prepared);
    git(['update-ref', '--no-deref', '-m', 'prepare MadOpenSpec ' + version, branch, commit, base]);
    install();
    expectedHead({branch, base: commit});
    verifyPaths(entries, true, true);
    return commit;
  });
}

async function run(args: string[], state: Progress) {
  repository();
  checkOrigin();
  const [command, choice, base, tagObject] = args;
  if (command === 'inspect' && args.length <= 2) return inspect(choice);
  if (command !== 'run' || args.length !== 4 || process.stdin.isTTY)
    throw Error('Expected inspect [choice] or run <choice> <base> <tag-object> with English notes on stdin.');
  const tools = ['.agents/skills/mad-openspec-release/scripts', 'scripts/release-evidence.ts'];
  if (git(['diff', '--name-only', 'HEAD', '--', ...tools]).stdout)
    throw Error('Local release scripts differ from committed source.');
  const notes = readFileSync(0, 'utf8').trim();
  const gh = githubApi(githubToken());
  async function select() {
    const evidence = await inspect(choice);
    if (!evidence.version || evidence.base !== base || evidence.baseline.object !== tagObject)
      throw Error('Source or stable baseline changed since inspection.');
    state.version = evidence.version;
    await preflight(gh, evidence.branch, base, evidence.version);
    return evidence;
  }
  const evidence = await select();
  const work = mkdtempSync(join(realpathSync(tmpdir()), 'mad-release-'));
  try {
    const prepared = snapshot(evidence, notes, work);
    state.stage = 'validation';
    const archive = await validate(prepared, work);
    await select();
    state.stage = 'publication';
    state.pending = 'apply validated edits and commit';
    state.source = commitRelease(prepared, work);
    state.writes.push('release commit');
    delete state.pending;
    await publish(gh, prepared.branch, state.source, prepared.version, archive, state);
    await follow(gh, prepared.version, state.source, state);
    state.stage = 'completion';
    return {...state, ...await complete(prepared.version)};
  } finally {
    rmSync(work, {recursive: true, force: true});
  }
}

const state: Progress = {stage: 'preparation', writes: []};
try {
  console.log(JSON.stringify(await run(process.argv.slice(2), state), null, 2));
} catch (error) {
  const failure = error as Error;
  console.error(JSON.stringify({...state, cause: failure.message, detail: (failure.cause as Error)?.message}));
  process.exitCode = 1;
}
