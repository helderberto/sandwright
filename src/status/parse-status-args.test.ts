import { parseStatusArgs } from './parse-status-args.ts';

describe('parseStatusArgs', () => {
  it('prints the summary once by default', () => {
    expect(parseStatusArgs([])).toEqual({ json: false, watch: false });
  });

  it('prints JSON with --json', () => {
    expect(parseStatusArgs(['--json'])).toEqual({ json: true, watch: false });
  });

  it('watches the runs table live with --watch', () => {
    expect(parseStatusArgs(['--watch'])).toEqual({ json: false, watch: true });
  });

  it('still takes --once, now the default', () => {
    expect(parseStatusArgs(['--once'])).toEqual({ json: false, watch: false });
  });

  it('refuses --json with --watch', () => {
    expect(() => parseStatusArgs(['--json', '--watch'])).toThrow(
      'Usage: sandwright status [--json | --watch]',
    );
  });

  it('refuses anything else', () => {
    expect(() => parseStatusArgs(['--all'])).toThrow('Usage: sandwright status [--json | --watch]');
  });
});
