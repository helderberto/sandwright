import { orderBySize } from './order-by-size.ts';

const item = (name: string, spec: { files: number; lines: number; blocks?: boolean }) => ({
  name,
  blocks: false,
  ...spec,
});

const names = (items: readonly { name: string }[]) => items.map(({ name }) => name);

describe('orderBySize', () => {
  it('puts fewer files first, then fewer lines', () => {
    const ordered = orderBySize([
      item('big', { files: 9, lines: 10 }),
      item('wide', { files: 3, lines: 90 }),
      item('small', { files: 3, lines: 20 }),
    ]);

    expect(names(ordered)).toEqual(['small', 'wide', 'big']);
  });

  it('keeps queue order for equal sizes', () => {
    const same = { files: 2, lines: 5 };

    const ordered = orderBySize([item('a', same), item('b', same), item('c', same)]);

    expect(names(ordered)).toEqual(['a', 'b', 'c']);
  });

  it('puts branches that block others first, small ones among them first', () => {
    const ordered = orderBySize([
      item('small', { files: 1, lines: 1 }),
      item('big-blocker', { files: 20, lines: 500, blocks: true }),
      item('mid-blocker', { files: 4, lines: 40, blocks: true }),
    ]);

    expect(names(ordered)).toEqual(['mid-blocker', 'big-blocker', 'small']);
  });

  it('does not change its input', () => {
    const input = [item('big', { files: 9, lines: 10 }), item('small', { files: 1, lines: 1 })];

    orderBySize(input);

    expect(names(input)).toEqual(['big', 'small']);
  });
});
