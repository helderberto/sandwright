import { sandboxFor } from './sandbox-for.ts';

describe('sandboxFor', () => {
  it('picks Seatbelt on macOS', () => {
    expect(sandboxFor('darwin')).toBe('seatbelt');
  });

  it('picks Bubblewrap on Linux, which includes WSL2', () => {
    expect(sandboxFor('linux')).toBe('bwrap');
  });
});
