import {spawnSync} from 'node:child_process';
import {existsSync, lstatSync, realpathSync} from 'node:fs';
import {resolve} from 'node:path';

export const root = realpathSync(new URL('../../../../', import.meta.url));

export type GitWorkspace = {index?: string; objects?: string; alternate?: string; allowed?: number[]; locale?: 'C'};

export function git(args: string[], input?: string | Buffer, {index, objects, alternate, allowed = [0], locale}: GitWorkspace = {}) {
  const result = spawnSync('git', ['--no-replace-objects', ...args], {
    cwd: root, input, encoding: 'utf8', timeout: 30_000, maxBuffer: 16 * 1024 * 1024,
    env: {...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1',
      ...(locale ? {LC_ALL: locale} : {}),
      ...(index ? {GIT_INDEX_FILE: index} : {}),
      ...(objects ? {GIT_OBJECT_DIRECTORY: objects, GIT_ALTERNATE_OBJECT_DIRECTORIES: JSON.stringify(gitPath('objects'))} : {}),
      ...(alternate ? {GIT_ALTERNATE_OBJECT_DIRECTORIES: JSON.stringify(alternate)} : {})},
  });
  if (result.error) throw result.error;
  if (!allowed.includes(result.status ?? -1))
    throw Error(`git ${args[0]} failed: ${result.stderr.trim() || result.status}`);
  return result;
}

export function repository() {
  // Repository and index overrides could redirect work to another checkout.
  const overrides = [
    'GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
    'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE', 'GIT_GRAFT_FILE', 'GIT_SHALLOW_FILE',
  ].filter(name => name in process.env);
  if (overrides.length) throw Error('Unset Git repository overrides: ' + overrides.join(', ') + '.');
  if (realpathSync(process.cwd()) !== root || git(['rev-parse', '--show-toplevel']).stdout.trim() !== root)
    throw Error('Run the release script from the root of its MadOpenSpec checkout.');
  if (git(['rev-parse', '--is-shallow-repository']).stdout.trim() !== 'false')
    throw Error('The stable baseline requires complete Git history.');
  for (const state of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-apply', 'rebase-merge', 'sequencer', 'info/grafts']) {
    if (existsSync(gitPath(state))) throw Error(`Uncertain Git state: ${state}.`);
  }
}

export function gitPath(name: string): string {
  return resolve(root, git(['rev-parse', '--git-path', name]).stdout.trim());
}

export function head() {
  const branch = git(['symbolic-ref', 'HEAD']).stdout.trim();
  if (!branch.startsWith('refs/heads/')) throw Error('Select a local source branch.');
  return {branch, base: git(['rev-parse', '--verify', 'HEAD^{commit}']).stdout.trim()};
}

export function indexPath() {
  const index = gitPath('index');
  const stat = lstatSync(index);
  if (!stat.isFile() || stat.nlink !== 1) throw Error('Uncertain ownership of the Git index.');
  return index;
}

export function blob(ref: string, file: string) {
  return git(['cat-file', 'blob', `${ref}:${file}`]).stdout;
}

export function patch(base: string, tree: string, workspace?: GitWorkspace) {
  return git(['-c', 'core.quotePath=true', 'diff-tree', '-r', '-p', '--binary', '--full-index',
    '--no-color', '--no-commit-id', '--no-ext-diff', '--no-textconv', '--no-renames',
    '--src-prefix=a/', '--dst-prefix=b/', '--diff-algorithm=myers', '--unified=3', base, tree], undefined, workspace).stdout;
}
