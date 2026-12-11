import { bonjourName } from './bonjour-name.ts';

describe('bonjourName', () => {
  it("reads a Mac's Bonjour name, which can differ from its host name", () => {
    const read = vi.fn(() => 'Helders-MacBook-Pro\n');

    expect(bonjourName({ platform: 'darwin', read, fallback: 'Helders-MBP' })).toBe(
      'Helders-MacBook-Pro',
    );
    expect(read).toHaveBeenCalledWith('scutil', ['--get', 'LocalHostName']);
  });

  it('falls back to the host name when the Mac has none set, or scutil fails', () => {
    const empty = () => '';
    const fails = () => {
      throw new Error('not set');
    };

    expect(bonjourName({ platform: 'darwin', read: empty, fallback: 'mac' })).toBe('mac');
    expect(bonjourName({ platform: 'darwin', read: fails, fallback: 'mac' })).toBe('mac');
  });

  it('uses the host name off macOS', () => {
    const read = vi.fn(() => 'unused');

    expect(bonjourName({ platform: 'linux', read, fallback: 'server' })).toBe('server');
    expect(read).not.toHaveBeenCalled();
  });
});
