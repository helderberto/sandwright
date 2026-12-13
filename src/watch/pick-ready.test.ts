import { pickReady } from './pick-ready.ts';

const issue = (number: number, areas: readonly string[] = []) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  parent: null,
  areas,
  url: `https://github.com/o/r/issues/${number}`,
});

describe('pickReady', () => {
  it('picks every ready issue', () => {
    expect(
      pickReady({ ready: [issue(1), issue(2)], running: [], holders: [], attempts: [] }),
    ).toEqual([
      { issue: issue(1), retry: false },
      { issue: issue(2), retry: false },
    ]);
  });

  it('skips an issue with a run in flight', () => {
    expect(
      pickReady({ ready: [issue(1), issue(2)], running: [1], holders: [], attempts: [] }),
    ).toEqual([{ issue: issue(2), retry: false }]);
  });

  it('retries a failed issue once', () => {
    expect(
      pickReady({
        ready: [issue(1)],
        running: [],
        holders: [],
        attempts: [{ issue: 1, ok: false }],
      }),
    ).toEqual([{ issue: issue(1), retry: true }]);
  });

  it('leaves an issue that failed twice', () => {
    const attempts = [
      { issue: 1, ok: false },
      { issue: 1, ok: false },
    ];

    expect(pickReady({ ready: [issue(1)], running: [], holders: [], attempts })).toEqual([]);
  });

  it('never runs an issue again once it succeeded, even while it stays open', () => {
    expect(
      pickReady({
        ready: [issue(1)],
        running: [],
        holders: [],
        attempts: [{ issue: 1, ok: true }],
      }),
    ).toEqual([]);
  });
});

describe('pickReady, machine stops', () => {
  const stop = (at: number) => ({ issue: 1, ok: false, machine: true, at });
  const pick = (input: { attempts: Parameters<typeof pickReady>[0]['attempts']; now: number }) =>
    pickReady({ ready: [issue(1)], running: [], holders: [], ...input });

  it('retries after the backoff, not before', () => {
    expect(pick({ attempts: [stop(0)], now: 59_999 })).toEqual([]);
    expect(pick({ attempts: [stop(0)], now: 60_000 })).toEqual([
      { issue: issue(1), retry: true, afterMachineStop: true },
    ]);
  });

  it('doubles the backoff with each machine stop', () => {
    expect(pick({ attempts: [stop(0), stop(60_000)], now: 179_999 })).toEqual([]);
    expect(pick({ attempts: [stop(0), stop(60_000)], now: 180_000 })).toHaveLength(1);
  });

  it('does not spend the issue its two attempts', () => {
    const attempts = [stop(0), stop(60_000), { issue: 1, ok: false }];

    expect(pick({ attempts, now: 1_000_000 })).toEqual([{ issue: issue(1), retry: true }]);
  });

  it('gives up after 5 machine stops in one watch', () => {
    const stops = (count: number) => Array.from({ length: count }, (_, n) => stop(n));

    expect(pick({ attempts: stops(4), now: 10 ** 9 })).toHaveLength(1);
    expect(pick({ attempts: stops(5), now: 10 ** 9 })).toEqual([]);
  });
});

describe('pickReady areas', () => {
  it('picks one issue per area, and issues from another area or none beside it', () => {
    const ready = [issue(1, ['dashboard']), issue(2, ['dashboard']), issue(3, ['hooks']), issue(4)];

    expect(
      pickReady({ ready, running: [], holders: [], attempts: [] }).map((pick) => pick.issue.number),
    ).toEqual([1, 3, 4]);
  });

  it('leaves an issue whose area a running issue holds', () => {
    const ready = [issue(2, ['dashboard']), issue(3, ['hooks'])];
    const holders = [{ number: 1, areas: ['dashboard'] }];

    expect(
      pickReady({ ready, running: [1], holders, attempts: [] }).map((pick) => pick.issue.number),
    ).toEqual([3]);
  });
});
