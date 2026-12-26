import {spawn} from 'node:child_process';
import {isAbsolute, normalize, relative, sep} from 'node:path';
import {realpathSync} from 'node:fs';

// The trusted caller supplies physical installation pins and cwd independently
// of the target. Never resolve a candidate project path in this process.
export function launch(pins: {node: string; entry: string; cwd: string}, root: string) {
  const canonical = (s: string) => s.normalize('NFD').toLowerCase();
  if (!isAbsolute(root) || normalize(root) !== root || root.endsWith('/')) throw Error('Expected a physical root');
  for (const trusted of [pins.node, pins.entry, pins.cwd]) {
    const rel = relative(canonical(root), canonical(trusted));
    if (!isAbsolute(trusted) || !(rel === '..' || rel.startsWith('..' + sep)) || realpathSync(trusted) !== trusted)
      throw Error('Unsafe installation or working directory');
  }
  return spawn(
    pins.node,
    ['--no-addons', '--no-global-search-paths', pins.entry, 'inspect', '--root', root, '--json'],
    {
      cwd: pins.cwd,
      env: {LANG: 'C', LC_ALL: 'C'},
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
    },
  );
}
