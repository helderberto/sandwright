import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { isProcessAlive } from '#/run-state';
import type { PreflightResult } from './preflight.ts';

export const FAILURE_TTL_MS = 10 * 60_000;
const POLL_MS = 2_000;

interface Stored {
  readonly at: number;
  readonly result: PreflightResult;
}

export interface PreflightKey {
  readonly repo: string;
  readonly sha: string;
  readonly checks: readonly string[];
}

export interface SharedPreflight {
  readonly dir: string;
  readonly log: (line: string) => void;
  readonly signal: AbortSignal;
  readonly now?: () => number;
  readonly alive?: (pid: number) => boolean;
  readonly pollMs?: number;
}

const nameOf = ({ repo, sha, checks }: PreflightKey) =>
  createHash('sha256')
    .update([repo, sha, ...checks].join('\0'))
    .digest('hex')
    .slice(0, 32);

const readStored = async (path: string): Promise<Stored | null> => {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as Stored;
  } catch {
    return null;
  }
};

// A pass stands for as long as the base sha does. A failure only for FAILURE_TTL_MS.
const usable = ({ stored, now }: { stored: Stored | null; now: number }) =>
  stored !== null && (stored.result.passed || now - stored.at < FAILURE_TTL_MS)
    ? stored.result
    : null;

const takeLock = async (path: string) => {
  try {
    await writeFile(path, `${process.pid}\n`, { flag: 'wx' });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      return false;
    }
    throw error;
  }
};

const dropDeadLock = async ({ path, alive }: { path: string; alive: (pid: number) => boolean }) => {
  const pid = Number.parseInt(await readFile(path, 'utf8').catch(() => ''), 10);
  if (Number.isNaN(pid) || !alive(pid)) {
    await rm(path, { force: true });
  }
};

// One preflight per repo, base sha and checks at a time, across every sandwright process.
// A later one reuses a pass, or waits for the one in flight and reuses its result.
// A stopped one ends at once without running the checks.
export const sharedPreflight = async ({
  shared,
  key,
  run,
}: {
  shared: SharedPreflight;
  key: PreflightKey;
  run: () => Promise<PreflightResult>;
}): Promise<PreflightResult> => {
  const { dir, log, signal, now = Date.now, alive = isProcessAlive, pollMs = POLL_MS } = shared;
  await mkdir(dir, { recursive: true });
  const name = nameOf(key);
  const resultPath = join(dir, `${name}.json`);
  const lockPath = join(dir, `${name}.lock`);
  const runLocked = async (): Promise<PreflightResult> => {
    try {
      const result = await run();
      if (!signal.aborted) {
        await writeFile(resultPath, `${JSON.stringify({ at: now(), result })}\n`);
      }
      return result;
    } finally {
      await rm(lockPath, { force: true });
    }
  };
  const attempt = async (): Promise<PreflightResult> => {
    if (signal.aborted) {
      return { passed: false, aborted: true };
    }
    const reused = usable({ stored: await readStored(resultPath), now: now() });
    if (reused !== null) {
      log(`preflight  reused the earlier result for ${key.sha.slice(0, 8)}`);
      return reused;
    }
    if (await takeLock(lockPath)) {
      return runLocked();
    }
    await dropDeadLock({ path: lockPath, alive });
    await sleep(pollMs, undefined, { signal }).catch(() => {});
    return attempt();
  };
  return attempt();
};

// The stored result for a repo, base sha and checks, when one still stands. Never runs the checks.
export const cachedPreflight = async ({
  dir,
  key,
  now = Date.now,
}: {
  dir: string;
  key: PreflightKey;
  now?: () => number;
}) => usable({ stored: await readStored(join(dir, `${nameOf(key)}.json`)), now: now() });
