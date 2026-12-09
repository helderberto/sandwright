import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { appendTail } from './capped-tail.ts';
import { OUTPUT_TAIL_BYTES } from './constants.ts';
import { bwrapPath } from './bwrap-path.ts';
import { exitCodeOf } from './exit-code.ts';
import type { RunOptions, RunResult } from './types.ts';

const killGroup = (pid: number | undefined) => {
  if (pid === undefined) {
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // The group is already gone.
  }
};

export interface Running {
  readonly done: Promise<RunResult>;
  readonly kill: () => void;
}

// bwrap in its own process group, so one kill takes the whole tree. Fd 3 is the watcher's pipe.
export const spawnBwrap = ({
  args,
  env,
  stdin,
  options,
}: {
  args: readonly string[];
  // The command's whole env: bwrap passes what it gets on, so nothing else of the host's gets in.
  env: Readonly<Record<string, string>>;
  stdin: string | undefined;
  options: RunOptions;
}): Running => {
  const child = spawn(bwrapPath(), [...args], {
    detached: true,
    stdio: ['pipe', 'pipe', 'pipe', 'pipe'],
    env,
  });
  const kill = () => killGroup(child.pid);
  const output = { stdout: '', stderr: '' };
  child.stdout.on('data', (chunk: Buffer) => {
    output.stdout = appendTail({
      tail: output.stdout,
      chunk: chunk.toString(),
      cap: OUTPUT_TAIL_BYTES,
    });
  });
  child.stderr.on('data', (chunk: Buffer) => {
    output.stderr = appendTail({
      tail: output.stderr,
      chunk: chunk.toString(),
      cap: OUTPUT_TAIL_BYTES,
    });
  });
  if (options.onLine !== undefined) {
    createInterface({ input: child.stdout }).on('line', options.onLine);
  }
  child.stdin.on('error', () => {});
  child.stdin.end(stdin ?? '');
  options.signal?.addEventListener('abort', kill, { once: true });
  if (options.signal?.aborted) {
    kill();
  }
  const timer = options.timeoutMs === undefined ? undefined : setTimeout(kill, options.timeoutMs);
  const done = new Promise<RunResult>((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', kill);
      child.stdio[3]?.destroy();
      resolve({ exitCode: exitCodeOf({ code, signal }), ...output });
    });
  });
  return { done, kill };
};
