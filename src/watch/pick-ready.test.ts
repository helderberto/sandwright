import { pickReady } from './pick-ready.ts';

const issue = (number: number) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  parent: null,
  areas: [],
  url: `https://github.com/o/r/issues/${number}`,
});

describe('pickReady', () => {
  it('picks every ready issue', () => {
    expect(pickReady({ ready: [issue(1), issue(2)], running: [], attempts: [] })).toEqual([
      { issue: issue(1), retry: false },
      { issue: issue(2), retry: false },
    ]);
  });

  it('skips an issue with a run in flight', () => {
    expect(pickReady({ ready: [issue(1), issue(2)], running: [1], attempts: [] })).toEqual([
      { issue: issue(2), retry: false },
    ]);
  });

  it('retries a failed issue once', () => {
    expect(
      pickReady({ ready: [issue(1)], running: [], attempts: [{ issue: 1, ok: false }] }),
    ).toEqual([{ issue: issue(1), retry: true }]);
  });

  it('leaves an issue that failed twice', () => {
    const attempts = [
      { issue: 1, ok: false },
      { issue: 1, ok: false },
    ];

    expect(pickReady({ ready: [issue(1)], running: [], attempts })).toEqual([]);
  });

  it('never runs an issue again once it succeeded, even while it stays open', () => {
    expect(
      pickReady({ ready: [issue(1)], running: [], attempts: [{ issue: 1, ok: true }] }),
    ).toEqual([]);
  });
});
