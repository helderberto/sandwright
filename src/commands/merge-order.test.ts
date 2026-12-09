import { mergeOrder } from './merge-order.ts';

const diff = (files: number, lines: number) => ({
  files: Array.from({ length: files }, (_, i) => ({ path: `f${i}`, added: lines, removed: 0 })),
  added: lines,
  removed: 0,
  compareUrl: null,
});

describe('mergeOrder', () => {
  it('lists run positions, smallest change first', () => {
    const order = mergeOrder({
      entries: [
        { diff: diff(8, 100), issue: 1 },
        { diff: diff(1, 5), issue: 2 },
        { diff: diff(3, 30), issue: 3 },
      ],
      blocking: [],
    });

    expect(order).toEqual([1, 2, 0]);
  });

  it('puts an issue that blocks another first, however big', () => {
    const order = mergeOrder({
      entries: [
        { diff: diff(1, 5), issue: 1 },
        { diff: diff(9, 900), issue: 2 },
      ],
      blocking: [2],
    });

    expect(order).toEqual([1, 0]);
  });

  it('puts a run with no known diff last', () => {
    const order = mergeOrder({
      entries: [
        { diff: null, issue: 1 },
        { diff: diff(9, 900), issue: 2 },
      ],
      blocking: [],
    });

    expect(order).toEqual([1, 0]);
  });
});
