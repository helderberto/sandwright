import { seatbeltArgs } from './seatbelt-args.ts';

describe('seatbeltArgs', () => {
  it('passes the profile, each parameter, then the command', () => {
    expect(
      seatbeltArgs({
        profile: { text: '(version 1)', params: { W0: '/w', R0: '/r' } },
        argv: ['sh', '-c', 'true'],
      }),
    ).toEqual(['-p', '(version 1)', '-D', 'W0=/w', '-D', 'R0=/r', 'sh', '-c', 'true']);
  });

  it('keeps an argv that looks like a flag after the parameters', () => {
    expect(
      seatbeltArgs({ profile: { text: 'p', params: {} }, argv: ['-D', 'W0=/evil'] }).slice(2),
    ).toEqual(['-D', 'W0=/evil']);
  });
});
