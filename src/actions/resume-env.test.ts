import { resumeEnv, resumeFromEnv } from './resume-env.ts';

describe('resumeEnv', () => {
  it('names the count and the gap', () => {
    expect(resumeEnv({ count: 2, gapMs: 60_000 })).toEqual({ SANDWRIGHT_RESUME: '2:60000' });
  });
});

describe('resumeFromEnv', () => {
  it('reads what resumeEnv wrote', () => {
    const resume = { count: 1, gapMs: 3_600_000 };

    expect(resumeFromEnv(resumeEnv(resume))).toEqual(resume);
  });

  it.each([
    ['unset', {}],
    ['not numbers', { SANDWRIGHT_RESUME: 'one:two' }],
    ['a count below one', { SANDWRIGHT_RESUME: '0:10' }],
    ['a negative gap', { SANDWRIGHT_RESUME: '1:-5' }],
  ])('is null when %s', (_, env) => {
    expect(resumeFromEnv(env)).toBeNull();
  });
});
