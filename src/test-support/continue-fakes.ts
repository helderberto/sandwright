import type { StartOutcome } from '#/actions';
import { fakeExec } from './fake-exec.ts';
import { runRecord } from './run-record.ts';

const branch = 'sandwright/fix-login-20261205-0930';
const id = runRecord().id;
const exists = { [`rev-parse --verify -q refs/heads/${branch}`]: 'abc123\n' };
const main = 'worktree /home/me/app\nHEAD 111\nbranch refs/heads/main';

// For tests of sandwright continue: the deps of an incomplete run whose branch exists.
export const continueDeps = ({
  record = runRecord({ status: 'incomplete' }),
  worktrees = [main],
  branchExists = true,
}: {
  record?: ReturnType<typeof runRecord>;
  worktrees?: readonly string[];
  branchExists?: boolean;
} = {}) => {
  const git = fakeExec({
    ...(branchExists ? exists : {}),
    'worktree list --porcelain': worktrees.join('\n\n'),
  });
  return {
    readRecord: vi.fn(async () => record),
    git: vi.fn(() => git),
    logsDir: '/home/me/.local/state/sandwright/logs',
    spawnRun: vi.fn(async () => 5150),
    writeRecord: vi.fn(async () => {}),
    lockStart: vi.fn(async (): Promise<string | null> => `/control/${id}.starting`),
    unlockStart: vi.fn(async () => {}),
    recordStartPid: vi.fn(async () => {}),
    awaitStart: vi.fn(async (): Promise<StartOutcome> => ({ kind: 'queued' })),
    fileExists: () => true,
    now: () => new Date('2026-12-05T11:02:03.000Z'),
  };
};
