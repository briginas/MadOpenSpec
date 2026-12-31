import {closeSync, copyFileSync, existsSync, fsyncSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {git, gitPath, head, indexPath, patch, repository, root} from './release-preparation-git.ts';
import type {GitWorkspace} from './release-preparation-git.ts';
import {inspect} from './release-preparation-versions.ts';
import type {HandoffRefs} from './release-preparation-versions.ts';
import {sha256, versionEdits} from './release-preparation-edits.ts';

type Evidence = Awaited<ReturnType<typeof inspect>>;
type Entry = {file: string; mode: string; oid: string; before: string; after: string};
type Review = {
  schemaVersion: 1;
  base: string;
  branch: string;
  baseline: Evidence['baseline'];
  version: string;
  notes: string;
  date: string;
  files: string[];
  tree: string;
  diff: string;
};

function outsideCheckout(file: string) {
  const resolved = resolve(file);
  const target = join(realpathSync(dirname(resolved)), basename(resolved));
  const commonGit = resolve(root, git(['rev-parse', '--git-common-dir']).stdout.trim());
  for (const directory of [root, realpathSync(gitPath('.')), realpathSync(commonGit)]) {
    const location = relative(directory, target);
    if (!location || (!isAbsolute(location) && location !== '..' && !location.startsWith('..' + sep)))
      throw Error('Keep release notes and review files outside the checkout and its Git metadata.');
  }
  return target;
}

function readPrivateFile(file: string) {
  const target = outsideCheckout(file);
  const stat = lstatSync(target);
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 2 * 1024 * 1024)
    throw Error('Use a regular release input file outside the checkout.');
  return readFileSync(target, 'utf8');
}

function withWorkspace<T>(run: (work: string) => T) {
  const work = mkdtempSync(join(realpathSync(tmpdir()), 'mad-release-'));
  try {return run(work);}
  finally {rmSync(work, {recursive: true, force: true});}
}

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

function makeReview(evidence: Evidence, notes: string, date: string) {
  const {base, branch, baseline, version} = evidence;
  if (!version) throw Error('Select a stable version first.');
  const entries = treeEntries(base, version, baseline, notes, date);
  const {tree, diff} = withWorkspace(work => {
    const workspace = {index: join(work, 'tree-index'), objects: join(work, 'objects')};
    mkdirSync(workspace.objects);
    const tree = writeTree(base, entries, workspace);
    git(['diff-tree', '-r', '--check', base, tree], undefined, workspace);
    return {tree, diff: patch(base, tree, workspace)};
  });
  if (!diff) throw Error('No release edits to review.');
  const review: Review = {schemaVersion: 1, base, branch, baseline, version, notes, date,
    files: entries.map(entry => entry.file), tree, diff};
  return {review, entries};
}

const serial = (review: Review) => JSON.stringify(review, null, 2) + '\n';

function expectedHead(expected: {base: string; branch: string}) {
  const actual = head();
  if (actual.base !== expected.base || actual.branch !== expected.branch)
    throw Error('Source branch or base commit changed. Review the release diff again.');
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

async function currentReview(file: string, id: string, verify = false, handoff?: HandoffRefs) {
  const contents = readPrivateFile(file);
  if (!/^[a-f0-9]{64}$/.test(id) || sha256(contents) !== id)
    throw Error('The review file does not match the reviewed ID.');
  const saved = JSON.parse(contents) as Review;
  if (saved.schemaVersion !== 1 || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(saved.base) ||
      typeof saved.version !== 'string' || typeof saved.notes !== 'string' || typeof saved.date !== 'string')
    throw Error('Invalid release review.');
  if (!verify) expectedHead(saved);
  const evidence = await inspect(saved.version, {branch: saved.branch, base: saved.base}, handoff);
  const result = makeReview(evidence, saved.notes, saved.date);
  if (serial(result.review) !== contents)
    throw Error('The baseline or release diff changed. Review the release diff again.');
  return result;
}

function verifyCommit(commit: string, review: Review, id: string) {
  const parents = git(['rev-list', '--parents', '-n', '1', commit]).stdout.trim();
  const tree = git(['rev-parse', commit + '^{tree}']).stdout.trim();
  const trailer = git(['show', '-s', '--format=%(trailers:key=Release-Review,valueonly)', commit]).stdout.trim();
  if (parents !== commit + ' ' + review.base || tree !== review.tree || trailer !== id || patch(review.base, commit) !== review.diff)
    throw Error('The source commit differs from the approved release diff. Qualification is blocked.');
}

function commitRelease(review: Review, entries: Entry[], id: string) {
  return withIndexLock((index, fd, install) => withWorkspace(work => {
    expectedHead(review);
    verifyPaths(entries, true);
    if (writeTree(review.base, entries, {index: join(work, 'tree-index')}) !== review.tree)
      throw Error('The prepared release tree differs from the approved release diff.');

    const copy = join(work, 'checkout-index');
    copyFileSync(index, copy);
    updateEntries({index: copy}, entries);
    writeFileSync(fd, readFileSync(copy));
    fsyncSync(fd);
    const commit = git(['commit-tree', review.tree, '-p', review.base, '-m', 'chore: prepare MadOpenSpec ' + review.version,
      '-m', 'Release-Review: ' + id]).stdout.trim();
    verifyCommit(commit, review, id);
    expectedHead(review);
    verifyPaths(entries, true);
    git(['update-ref', '--no-deref', '-m', 'prepare MadOpenSpec ' + review.version, review.branch, commit, review.base]);
    install();
    return commit;
  }));
}

function verifiedSource(review: Review, entries: Entry[], commit: string, id: string) {
  expectedHead({branch: review.branch, base: commit});
  verifyCommit(commit, review, id);
  verifyPaths(entries, true, true);
  return {state: 'verified', source: commit, version: review.version, baseline: review.baseline.tag};
}

export async function verifyReviewedSource(file: string, id: string, expectedSource: string, handoff?: HandoffRefs) {
  const {review, entries} = await currentReview(file, id, true, handoff);
  const verified = verifiedSource(review, entries, expectedSource, id);
  return {...verified, baseline: review.baseline, branch: review.branch, base: review.base};
}

async function run(args: string[]) {
  repository();
  const [command, first, second, third, fourth, fifth] = args;
  if (command === 'inspect' && args.length <= 2) return inspect(first);
  if (command === 'plan' && args.length === 6) {
    const [choice, base, tagObject, notesFile, reviewFile] = [first, second, third, fourth, fifth];
    const evidence = await inspect(choice);
    if (evidence.base !== base || evidence.baseline.object !== tagObject)
      throw Error('The source range changed. Inspect it again before writing release notes.');
    const {review, entries} = makeReview(evidence, readPrivateFile(notesFile).trim(), new Date().toISOString().slice(0, 10));
    expectedHead(review);
    verifyPaths(entries, false);
    const contents = serial(review);
    const target = outsideCheckout(reviewFile);
    writeFileSync(target, contents, {mode: 0o600, flag: 'wx'});
    return {state: 'planned', file: target, reviewId: sha256(contents), ...review};
  }
  if (['apply', 'commit', 'verify'].includes(command) && args.length === 3) {
    const {review, entries} = await currentReview(first, second, command === 'verify');
    if (command === 'apply') {
      withIndexLock(() => {
        expectedHead(review);
        verifyPaths(entries, false);
        git(['apply', '--whitespace=error-all', '--check', '-'], review.diff);
        git(['apply', '--whitespace=error-all', '-'], review.diff);
        verifyPaths(entries, true);
        expectedHead(review);
      });
      return {state: 'prepared', reviewId: second, ...review};
    }
    const source = command === 'commit' ? commitRelease(review, entries, second) : head().base;
    return verifiedSource(review, entries, source, second);
  }
  throw Error('Usage: release-preparation.ts inspect [patch|minor|major|X.Y.Z] | ' +
    'plan <choice> <base> <tag-object> <notes-file> <new-review-file> | apply|commit|verify <review-file> <review-id>');
}

if (process.argv[1] && existsSync(process.argv[1]) && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    console.log(JSON.stringify(await run(process.argv.slice(2)), null, 2));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
