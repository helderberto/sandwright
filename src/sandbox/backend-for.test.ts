import { backendFor } from './backend-for.ts';

describe('backendFor', () => {
  it('picks Bubblewrap on Linux and Seatbelt on macOS', () => {
    expect(backendFor('linux')).toBe('bubblewrap');
    expect(backendFor('darwin')).toBe('seatbelt');
  });

  it('refuses any other platform instead of running unsandboxed', () => {
    expect(() => backendFor('win32')).toThrow(
      'the sandwright sandbox runs only on Linux and macOS, and this is win32',
    );
  });
});
