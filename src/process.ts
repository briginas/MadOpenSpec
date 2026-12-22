import type {ProcessOptions, ProcessResult} from './types.ts';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {CliError} from './errors.ts';

export function execute(file: string, args: string[], {cwd, env = process.env, timeout = 120000}: ProcessOptions = {}): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {cwd, env, shell: false, stdio: ['ignore', 'pipe', 'pipe']});
    const stdout: Buffer[] = [], stderr: Buffer[] = [];
    let size = 0;
    let failure: string | undefined;
    const stop = (message: string) => {
      failure ??= message;
      child.kill('SIGKILL');
    };
    const timer = setTimeout(() => stop('Subprocess timed out'), timeout);
    for (const [stream, chunks] of [[child.stdout, stdout], [child.stderr, stderr]] as const) {
      stream.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 16 * 1024 * 1024) return stop('Subprocess output exceeded the size limit');
        chunks.push(chunk);
      });
    }
    child.on('error', error => {
      clearTimeout(timer);
      reject(new CliError('PROCESS_FAILED', `Could not start ${path.basename(file)}: ${error.message}`));
    });
    child.on('close', code => {
      clearTimeout(timer);
      if (failure) return reject(new CliError('PROCESS_FAILED', failure));
      resolve({code, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8')});
    });
  });
}
