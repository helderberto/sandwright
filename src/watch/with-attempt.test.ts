import { withAttempt } from './with-attempt.ts';
import type { WatchState } from './types.ts';

const state: WatchState<string> = {
  running: [],
  attempts: [],
  usage: [],
  results: [],
  head: null,
  stale: [],
  pullAttempts: [],
  machineDownSince: null,
  held: false,
  lessonAt: null,
  choreAttempts: [],
};
const times = { finishedAt: 2000, startedAt: 1000 };

describe('withAttempt', () => {
  it('adds an issue attempt, marking a machine stop with when it ended', () => {
    const task = { kind: 'issue', number: 4, areas: [] } as const;

    expect(withAttempt({ state, task, ok: false, machine: true, ...times }).attempts).toEqual([
      { issue: 4, ok: false, machine: true, at: 2000 },
    ]);
  });

  it('adds a pull attempt for its head', () => {
    const task = { kind: 'pull', number: 9, head: 'h', issues: [] } as const;

    expect(withAttempt({ state, task, ok: true, machine: false, ...times }).pullAttempts).toEqual([
      { pull: 9, head: 'h', ok: true },
    ]);
  });

  it('adds a chore attempt for when it started, whatever its outcome', () => {
    const task = { kind: 'chore', brief: 'chores/deps.md' } as const;

    expect(withAttempt({ state, task, ok: false, machine: false, ...times }).choreAttempts).toEqual(
      [{ brief: 'chores/deps.md', at: new Date(1000) }],
    );
  });
});
