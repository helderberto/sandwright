import { SANDBOX } from '#/shared';
import { sandboxFor } from './sandbox-for.ts';

describe('sandboxFor', () => {
  it('picks Seatbelt on macOS', () => {
    expect(sandboxFor('darwin')).toBe(SANDBOX.seatbelt);
  });

  it('picks Bubblewrap on Linux, which includes WSL2', () => {
    expect(sandboxFor('linux')).toBe(SANDBOX.bwrap);
  });
});
