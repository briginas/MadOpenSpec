#!/usr/bin/env node
const args = process.argv.slice(2);

if (args[0] === 'inspect') {
  const started = performance.now();
  const {run} = await import('./entry.ts');
  const result = await run(args.slice(1), async (root, deadline) => {
    const {inspect} = await import('./inspect.ts');
    return inspect(root, deadline);
  }, started);
  if (result.json) process.stdout.write(result.json + '\n');
  else process.stderr.write('Usage: mad-openspec inspect --root <absolute-project-directory> --json\n');
  process.exitCode = result.exit;
} else {
  const {runCli} = await import('../../src/cli.ts');
  process.exitCode = await runCli(args);
}
