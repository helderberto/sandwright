import { parseResumeArgs } from './parse-resume-args.ts';

describe('parseResumeArgs', () => {
  it('asks first by default', () => {
    expect(parseResumeArgs([])).toEqual({ yes: false });
  });

  it('skips the question with --yes', () => {
    expect(parseResumeArgs(['--yes'])).toEqual({ yes: true });
  });

  it('refuses anything else', () => {
    expect(() => parseResumeArgs(['--all'])).toThrow('Usage: sandwright resume [--yes]');
  });
});
