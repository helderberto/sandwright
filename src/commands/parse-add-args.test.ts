import { parseAddArgs } from './parse-add-args.ts';

describe('parseAddArgs', () => {
  it('takes the repo and the init flags', () => {
    expect(parseAddArgs(['../shop', '--yes'])).toEqual({
      target: '../shop',
      yes: true,
      dryRun: false,
    });
  });

  it('needs a repo', () => {
    expect(() => parseAddArgs(['--dry-run'])).toThrow('Usage: sandwright add');
  });

  it('refuses an unknown flag', () => {
    expect(() => parseAddArgs(['../shop', '--force'])).toThrow('Unknown add option: --force');
  });
});
