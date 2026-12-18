import {readFile} from 'node:fs/promises';
import {assertWritablePath} from './paths.ts';
import {asError} from './errors.ts';
import type {Project, Issue} from './types.ts';

export function snapshotReader(project: Pick<Project, 'root'>) {
  const snapshots = new Map<string, Buffer | null>();
  const read = async (relative: string, optional = false) => {
    const file = await assertWritablePath(project.root, relative);
    let bytes: Buffer | null;
    try {bytes = await readFile(file);} catch (caught) {if (!optional || asError(caught).code !== 'ENOENT') throw caught; bytes = null;}
    if (!snapshots.has(relative)) snapshots.set(relative, bytes);
    return bytes;
  };
  const verify = async (): Promise<Issue[]> => {
    const issues: Issue[] = [];
    for (const [relative, before] of snapshots) {
      try {
        const after = await read(relative, true);
        if (before === null ? after !== null : after === null || !before.equals(after)) throw new Error('changed');
      } catch {
        issues.push({code: 'SOURCE_CHANGED', message: 'Исходные данные изменены во время проверки; повторите команду', path: relative});
      }
    }
    return issues;
  };
  return {read, verify};
}
