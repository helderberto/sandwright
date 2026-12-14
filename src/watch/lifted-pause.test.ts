import { liftedPause } from './lifted-pause.ts';
import type { WatchState } from './types.ts';

const state = (held: boolean): WatchState<string> => ({
  running: [],
  attempts: [
    { issue: 7, ok: false, machine: true, at: 1 },
    { issue: 7, ok: false },
  ],
  usage: [],
  results: [],
  head: null,
  stale: [],
  pullAttempts: [],
  machineDownSince: null,
  held,
  choreAttempts: [],
  lessonAt: null,
});

describe('liftedPause', () => {
  it('drops the machine stops, and only those, once a pause lifts', () => {
    const next = liftedPause({ state: state(true), held: false });

    expect(next.attempts).toEqual([{ issue: 7, ok: false }]);
    expect(next.held).toBe(false);
  });

  it('keeps every attempt while paused, or while not paused', () => {
    expect(liftedPause({ state: state(true), held: true }).attempts).toHaveLength(2);
    expect(liftedPause({ state: state(false), held: false }).attempts).toHaveLength(2);
    expect(liftedPause({ state: state(false), held: true }).held).toBe(true);
  });
});
