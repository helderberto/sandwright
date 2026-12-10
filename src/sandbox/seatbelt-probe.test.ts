import { describeSeatbeltFailure, refusalOfDarwin } from './seatbelt-probe.ts';

describe('refusalOfDarwin', () => {
  it('refuses a Darwin older than 23, which is macOS 13', () => {
    expect(refusalOfDarwin('22.6.0')).toMatch(/macOS 14 or later/);
  });

  it('accepts Darwin 23 and later', () => {
    expect(refusalOfDarwin('23.0.0')).toBeNull();
    expect(refusalOfDarwin('27.2.0')).toBeNull();
  });

  it('refuses a release it cannot read', () => {
    expect(refusalOfDarwin('')).toMatch(/macOS 14 or later/);
  });
});

describe('describeSeatbeltFailure', () => {
  it('explains a nested sandbox and says to switch the agent own sandbox off', () => {
    const failure = describeSeatbeltFailure('sandbox-exec: sandbox_apply: Operation not permitted');

    expect(failure.fix).toMatch(/inside another sandbox.*agent's own sandbox/s);
  });

  it('points at sandbox-exec for any other failure', () => {
    expect(describeSeatbeltFailure('boom').fix).toMatch(/sandbox-exec/);
  });
});
