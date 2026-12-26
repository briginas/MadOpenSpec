import {spawn} from 'node:child_process';
import {release} from 'node:os';
import {lstatSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {Budget, fail, limits, type Code} from './report.ts';

export const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex');
export function helper() {
  if (process.platform !== 'darwin') fail('UNSUPPORTED_PLATFORM');
  const file = fileURLToPath(new URL('./reader', import.meta.url));
  const pin = JSON.parse(readFileSync(file + '.json', 'utf8'));
  if (process.arch !== pin.arch || release() !== pin.kernel || process.version !== pin.node)
    fail('UNSUPPORTED_PLATFORM');
  const st = lstatSync(file);
  if (!st.isFile() || st.nlink !== 1 || (st.mode & 0o7777) !== 0o755 || digest(readFileSync(file)) !== pin.sha256)
    fail('READER_UNAVAILABLE');
  return file;
}

const errors: Code[] = [
  'READER_UNAVAILABLE',
  'READER_UNAVAILABLE',
  'UNSAFE_PATH',
  'SOURCE_UNREADABLE',
  'SOURCE_CHANGED',
  'LIMIT_EXCEEDED',
  'UNSUPPORTED_PLATFORM',
];
type Operation = 'R' | 'F' | 'L' | 'Q';
export type Query = (op: Operation, path: string) => Promise<{identity: string; data: Buffer} | null>;

// Only the trusted build supplies the executable. No project data enters argv or env.
export async function session<T>(
  file: string,
  root: string,
  consume: (query: Query, budget: Budget) => Promise<T>,
  signal: AbortSignal,
  deadline = performance.now() + limits.milliseconds,
  beforeList?: () => void,
) {
  if (performance.now() >= deadline) fail('LIMIT_EXCEEDED');
  const budget = new Budget();
  const child = spawn(file, [], {stdio: ['pipe', 'pipe', 'ignore'], env: {}});
  const closed = new Promise<boolean>((resolve) => {
    child.once('error', () => resolve(false));
    child.once('close', (code) => resolve(code === 0));
  });
  const stop = () => {
    child.kill('SIGKILL');
  };
  child.stdin.on('error', stop);
  let expired = false;
  const timer = setTimeout(
    () => {
      expired = true;
      stop();
    },
    Math.ceil(deadline - performance.now()),
  );
  signal.addEventListener('abort', stop, {once: true});
  const check = () => {
    if (expired || performance.now() >= deadline) fail('LIMIT_EXCEEDED');
    if (signal.aborted) fail('READER_UNAVAILABLE');
  };
  const chunks = child.stdout[Symbol.asyncIterator]();
  let pending: Buffer = Buffer.alloc(0);
  async function take(length: number) {
    const data = Buffer.alloc(length);
    for (let offset = 0; offset < length; ) {
      if (!pending.length) {
        const chunk = await chunks.next();
        check();
        if (chunk.done) fail('READER_UNAVAILABLE');
        pending = chunk.value;
      }
      const n = pending.copy(data, offset);
      offset += n;
      pending = pending.subarray(n);
    }
    return data;
  }
  let sequence = 0;
  const query: Query = async (op, path) => {
    check();
    // Reserve the last native frame for the final root check.
    if (sequence >= limits.requests - 1 && op !== 'Q') fail('LIMIT_EXCEEDED');
    const body = Buffer.from(op + path);
    if (body.length > 1024) fail('LIMIT_EXCEEDED');
    const header = Buffer.alloc(4);
    header.writeUInt32BE(body.length);
    child.stdin.write(Buffer.concat([header, body]));
    let length = (await take(4)).readUInt32BE();
    const listing = length === 8 && op === 'L';
    if (listing) {
      const request = await take(8);
      if (request.readUInt32BE() !== sequence + 1 || request.readUInt32BE(4) !== 7) fail('READER_UNAVAILABLE');
      beforeList?.();
      check();
      child.stdin.write(request.subarray(0, 4));
      length = (await take(4)).readUInt32BE();
    }
    if (length < 20 || length > 20 + limits.file) fail('READER_UNAVAILABLE');
    const frame = await take(length);
    const code = frame.readUInt32BE(4);
    const identity = frame.subarray(8, 20).toString('hex');
    const data = frame.subarray(20);
    if (
      frame.readUInt32BE() !== ++sequence ||
      code >= errors.length ||
      (code && data.length) ||
      ((op === 'R' || op === 'Q') && (code === 1 || data.length))
    )
      fail('READER_UNAVAILABLE');
    if (code === 1 && !listing) return null;
    if (code) fail(errors[code]);
    if (/^0+$/.test(identity) || (op === 'L' && !listing)) fail('READER_UNAVAILABLE');
    budget.charge('bytes', data.length);
    if (op === 'L') {
      if (data.length && data.at(-1) !== 0) fail('READER_UNAVAILABLE');
      for (const byte of data) if (!byte) budget.charge('entries', 1);
    }
    return {identity, data};
  };
  try {
    const initial = await query('R', root);
    const result = await consume(query, budget);
    const final = await query('Q', '');
    if (initial?.identity !== final?.identity) fail('SOURCE_CHANGED');
    child.stdin.end();
    if (pending.length || !(await chunks.next()).done || !(await closed)) fail('READER_UNAVAILABLE');
    check();
    return result;
  } finally {
    if (child.exitCode === null && !child.signalCode) stop();
    child.stdin.destroy();
    child.stdout.destroy();
    await closed;
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}
