import path from 'node:path';
import {realpath, lstat} from 'node:fs/promises';
import {asError, CliError} from './errors.ts';

export function isWithin(root: string, target: string) {
  const relative = path.relative(root, target);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

// Check the closest existing ancestor, including symlink targets of missing leaves.
export async function assertWritablePath(root: string, target: string) {
  const base = path.resolve(root);
  const absolute = path.resolve(base, target);
  const fail = () => {throw new CliError('UNSAFE_PATH', `Path is outside the project: ${target}`, {path: target});};
  if (!isWithin(base, absolute)) fail();
  const physicalRoot = await realpath(base);
  let ancestor = absolute;
  while (true) {
    try {
      await lstat(ancestor);
      if (!isWithin(physicalRoot, await realpath(ancestor))) fail();
      break;
    } catch (caught) {const error = asError(caught);
      if (error.code !== 'ENOENT') throw error;
      // A dangling symlink is not a nonexistent leaf to be filled in.
      try { if ((await lstat(ancestor)).isSymbolicLink()) fail(); } catch (caught) {const e = asError(caught); if (e.code !== 'ENOENT') throw e; }
      const parent = path.dirname(ancestor);
      if (parent === ancestor) fail();
      ancestor = parent;
    }
  }
  return absolute;
}
