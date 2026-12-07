import { parseRunArgs } from './parse-run-args.ts';

describe('parseRunArgs, --context-limit', () => {
  it.each([
    ['200000', { tokens: 200000 }],
    ['70%', { percent: 70 }],
  ])('reads %s', (value, contextLimit) => {
    expect(
      parseRunArgs({ argv: ['--context-limit', value], cwd: '/w' }).overrides.contextLimit,
    ).toEqual(contextLimit);
  });

  it('refuses a share over 100%', () => {
    expect(() => parseRunArgs({ argv: ['--context-limit', '120%'], cwd: '/w' })).toThrow(
      '--context-limit must be a token count',
    );
  });
});
