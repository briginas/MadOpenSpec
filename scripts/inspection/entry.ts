import {limits, response, type Report} from './report.ts';

export function argumentsForInspection(args: string[]) {
  if (args.length !== 3) return null;
  const [flag, root, json] = args[0] === '--json' ? [args[1], args[2], args[0]] : args;
  return flag === '--root' && root.startsWith('/') && json === '--json' ? root : null;
}

export async function run(
  args: string[],
  inspect: (root: string, deadline: number) => Promise<Report>,
  started = performance.now(),
) {
  const root = argumentsForInspection(args);
  if (!root) return {exit: 2, json: null};
  const deadline = started + limits.milliseconds;
  return response(() => inspect(root, deadline), limits.output, deadline);
}
