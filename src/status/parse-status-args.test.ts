import { parseStatusArgs } from './parse-status-args.ts';

describe('parseStatusArgs', () => {
  it('prints the summary once by default', () => {
    expect(parseStatusArgs([])).toEqual({ json: false, watch: false, once: false });
  });

  it('prints JSON with --json', () => {
    expect(parseStatusArgs(['--json'])).toEqual({ json: true, watch: false, once: false });
  });

  it('watches the runs table live with --watch', () => {
    expect(parseStatusArgs(['--watch'])).toEqual({ json: false, watch: true, once: false });
  });

  it('prints once with --once, even on a terminal', () => {
    expect(parseStatusArgs(['--once'])).toEqual({ json: false, watch: false, once: true });
  });

  it('refuses --json with --watch', () => {
    expect(() => parseStatusArgs(['--json', '--watch'])).toThrow(
      'Usage: sandwright status [--once | --json | --watch]',
    );
  });

  it('refuses anything else', () => {
    expect(() => parseStatusArgs(['--all'])).toThrow(
      'Usage: sandwright status [--once | --json | --watch]',
    );
  });
});
