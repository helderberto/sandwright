import { parseStatusArgs } from './parse-status-args.ts';

describe('parseStatusArgs', () => {
  it('watches live by default', () => {
    expect(parseStatusArgs([])).toEqual({ once: false });
  });

  it('prints once with --once', () => {
    expect(parseStatusArgs(['--once'])).toEqual({ once: true });
  });

  it('refuses anything else', () => {
    expect(() => parseStatusArgs(['--json'])).toThrow('Usage: sandwright status [--once]');
  });
});
