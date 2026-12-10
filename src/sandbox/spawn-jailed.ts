import { spawn } from 'node:child_process';
import { appendTail } from './capped-tail.ts';
import { OUTPUT_TAIL_BYTES } from './constants.ts';
import { exitCodeOf } from './exit-code.ts';
import { createLineReader } from './line-reader.ts';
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
  readonly pid: number | undefined;
}

// A jail launcher in its own process group, so one kill takes the whole tree.
// With `watcherFd`, fd 3 is a pipe the host holds open for a watcher inside the jail.
export const spawnJailed = ({
  bin,
  args,
  env,
  stdin,
  options,
  watcherFd,
  cwd,
}: {
  bin: string;
  // Where the command starts, for a launcher with no chdir of its own.
  cwd?: string;
  args: readonly string[];
  // The command's whole env: the launcher passes what it gets on, so nothing else of the host's gets in.
  env: Readonly<Record<string, string>>;
  stdin: string | undefined;
  options: RunOptions;
  watcherFd: boolean;
}): Running => {
  const child = spawn(bin, [...args], {
    detached: true,
    cwd,
    stdio: watcherFd ? ['pipe', 'pipe', 'pipe', 'pipe'] : ['pipe', 'pipe', 'pipe'],
    env,
  });
  const kill = () => killGroup(child.pid);
  const output = { stdout: '', stderr: '' };
  const stdoutReader = createLineReader({
    onText: (chunk) => {
      output.stdout = appendTail({ tail: output.stdout, chunk, cap: OUTPUT_TAIL_BYTES });
    },
    onLine: options.onLine,
  });
  const stderrReader = createLineReader({
    onText: (chunk) => {
      output.stderr = appendTail({ tail: output.stderr, chunk, cap: OUTPUT_TAIL_BYTES });
    },
  });
  child.stdout.on('data', stdoutReader.push);
  child.stderr.on('data', stderrReader.push);
  child.stdout.once('end', stdoutReader.end);
  child.stderr.once('end', stderrReader.end);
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
  return { done, kill, pid: child.pid };
};
