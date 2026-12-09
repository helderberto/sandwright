import type { FLAKY_HOW } from './constants.ts';

export type FlakyHow = (typeof FLAKY_HOW)[keyof typeof FLAKY_HOW];

// A test file a check failed on, that the run's branch didn't add or change, and isn't to blame for.
export interface FlakyTest {
  readonly file: string;
  readonly how: FlakyHow;
}
