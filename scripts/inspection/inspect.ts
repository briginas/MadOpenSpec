import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {helper, session} from './session.ts';
import {selection} from './selection.ts';
import {fail, Failure, type Code} from './report.ts';

// Keep the watchdog responsive while a synchronous format parser handles untrusted bytes.
export async function inspect(root: string, deadline: number) {
  if (performance.now() >= deadline) fail('LIMIT_EXCEEDED');
  const file = helper();
  const controller = new AbortController();
  const {signal} = controller;
  const cancel = () => controller.abort(new Failure('READER_UNAVAILABLE'));
  process.once('SIGINT', cancel);
  process.once('SIGTERM', cancel);
  const parser = new Worker(new URL('./parser-worker.js', import.meta.url), {
    resourceLimits: {maxOldGenerationSizeMb: 64, maxYoungGenerationSizeMb: 16},
    stdout: true,
    stderr: true,
  });
  const timer = setTimeout(
    () => controller.abort(new Failure('LIMIT_EXCEEDED')),
    Math.ceil(deadline - performance.now()),
  );
  parser.on('error', (error) =>
    controller.abort(
      new Failure(
        'code' in error && error.code === 'ERR_WORKER_OUT_OF_MEMORY' ? 'LIMIT_EXCEEDED' : 'READER_UNAVAILABLE',
      ),
    ),
  );
  parser.once('exit', cancel);
  async function decode(path: string, data: Buffer, code: Code) {
    parser.postMessage({path, data, code});
    const [reply] = await once(parser, 'message', {signal});
    if (reply.error) fail(reply.error);
    return reply.value;
  }
  try {
    return await session(file, root, (query, budget) => selection(query, budget, decode), signal, deadline);
  } catch (error) {
    if (signal.aborted) throw signal.reason;
    throw error;
  } finally {
    clearTimeout(timer);
    process.off('SIGINT', cancel);
    process.off('SIGTERM', cancel);
    parser.off('exit', cancel);
    await parser.terminate();
  }
}
