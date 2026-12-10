import { parseInitArgs } from './parse-init-args.ts';

describe('parseInitArgs', () => {
  it('asks and writes by default', () => {
    expect(parseInitArgs([])).toEqual({ yes: false, dryRun: false });
  });

  it('reads --yes and --dry-run', () => {
    expect(parseInitArgs(['--yes', '--dry-run'])).toEqual({ yes: true, dryRun: true });
  });

  it('refuses an unknown option', () => {
    expect(() => parseInitArgs(['--force'])).toThrow('Unknown init option: --force');
  });
});
