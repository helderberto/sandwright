import { pickPulls } from './pick-pulls.ts';

const stale = (pull: number) => ({
  pull,
  base: 'main',
  reason: 'conflicts in a.ts',
  issues: [pull + 10],
});

describe('pickPulls', () => {
  it('picks each stale pull request', () => {
    expect(
      pickPulls({ stale: [stale(1)], head: 'h1', running: [], busy: [], attempts: [] }),
    ).toEqual([{ stale: stale(1), retry: false }]);
  });

  it('skips one whose catch-up is in flight', () => {
    expect(
      pickPulls({ stale: [stale(1)], head: 'h1', running: [1], busy: [], attempts: [] }),
    ).toEqual([]);
  });

  it('skips one whose issue has a run in flight on its branch', () => {
    expect(
      pickPulls({ stale: [stale(1), stale(2)], head: 'h1', running: [], busy: [11], attempts: [] }),
    ).toEqual([{ stale: stale(2), retry: false }]);
  });

  it('tries again once after a failed catch-up', () => {
    const attempts = [{ pull: 1, head: 'h1', ok: false }];
    expect(pickPulls({ stale: [stale(1)], head: 'h1', running: [], busy: [], attempts })).toEqual([
      { stale: stale(1), retry: true },
    ]);
  });

  it('leaves it after two failed catch-ups on the same head', () => {
    const attempts = [
      { pull: 1, head: 'h1', ok: false },
      { pull: 1, head: 'h1', ok: false },
    ];
    expect(pickPulls({ stale: [stale(1)], head: 'h1', running: [], busy: [], attempts })).toEqual(
      [],
    );
  });

  it('tries again once the default branch moves again', () => {
    const attempts = [
      { pull: 1, head: 'h1', ok: false },
      { pull: 1, head: 'h1', ok: false },
    ];
    expect(pickPulls({ stale: [stale(1)], head: 'h2', running: [], busy: [], attempts })).toEqual([
      { stale: stale(1), retry: false },
    ]);
  });

  it('never runs it again on that head once it caught up', () => {
    const attempts = [{ pull: 1, head: 'h1', ok: true }];
    expect(pickPulls({ stale: [stale(1)], head: 'h1', running: [], busy: [], attempts })).toEqual(
      [],
    );
  });
});
