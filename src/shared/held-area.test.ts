import { heldArea } from './held-area.ts';

describe('heldArea', () => {
  it('names the first area a running issue holds, and that issue', () => {
    expect(
      heldArea({
        areas: ['hooks', 'dashboard'],
        holders: [
          { number: 118, areas: ['docs'] },
          { number: 119, areas: ['dashboard'] },
        ],
      }),
    ).toEqual({ area: 'dashboard', holder: 119 });
  });

  it('is null when no running issue shares an area', () => {
    expect(
      heldArea({ areas: ['hooks'], holders: [{ number: 119, areas: ['dashboard'] }] }),
    ).toBeNull();
  });

  it('is null for an issue without an area', () => {
    expect(heldArea({ areas: [], holders: [{ number: 119, areas: ['dashboard'] }] })).toBeNull();
  });
});
