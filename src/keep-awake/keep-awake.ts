import { spawn as spawnProcess } from 'node:child_process';
import { errorMessage } from '#/shared';
import { inhibitorCommand } from './inhibitor-command.ts';
import type { InhibitorCommand, KeepAwake, SpawnInhibitor } from './types.ts';

const spawnInhibitor: SpawnInhibitor = ({ bin, args }) =>
  spawnProcess(bin, [...args], { stdio: 'ignore' });

const reasonOf = ({ error, bin }: { error: NodeJS.ErrnoException; bin: string }) =>
  error.code === 'ENOENT' ? `${bin} not found` : error.message;

// Never fails the run: a missing or broken inhibitor only warns, once.
export const startKeepAwake = ({
  command,
  spawn,
  started,
  warn,
}: {
  command: InhibitorCommand;
  spawn: SpawnInhibitor;
  started: () => void;
  warn: (message: string) => void;
}): KeepAwake => {
  const settled = new AbortController();
  const fail = (reason: string) => {
    if (!settled.signal.aborted) {
      settled.abort();
      warn(`Couldn't keep the machine awake: ${reason}`);
    }
  };
  try {
    const child = spawn(command);
    child.once('spawn', started);
    child.once('error', (error) => fail(reasonOf({ error, bin: command.bin })));
    // A null code means a signal ended it: our own stop, or Ctrl-C reaching the process group.
    child.once('exit', (code) => {
      if (code !== null) {
        fail(`${command.bin} exited with code ${code}`);
      }
    });
    return {
      stop: () => {
        settled.abort();
        child.kill();
      },
    };
  } catch (error) {
    fail(errorMessage(error));
    return { stop: () => {} };
  }
};

// Runs the task with the machine kept awake, and lets it sleep again however the task ends.
export const keepingAwake = async <T>(
  {
    enabled,
    platform,
    headless,
    pid,
    spawn = spawnInhibitor,
    log,
    warn,
  }: {
    enabled: boolean;
    platform: NodeJS.Platform;
    // A server has no sleep to prevent.
    headless: boolean;
    pid: number;
    spawn?: SpawnInhibitor;
    log: (message: string) => void;
    warn: (message: string) => void;
  },
  task: () => Promise<T>,
): Promise<T> => {
  const command = enabled && !headless ? inhibitorCommand({ platform, pid }) : null;
  if (command === null) {
    return task();
  }
  const awake = startKeepAwake({
    command,
    spawn,
    started: () => log(`Keeping the machine awake until the batch ends (${command.bin})`),
    warn,
  });
  process.once('exit', awake.stop);
  try {
    return await task();
  } finally {
    process.off('exit', awake.stop);
    awake.stop();
  }
};
