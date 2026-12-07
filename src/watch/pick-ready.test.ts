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
