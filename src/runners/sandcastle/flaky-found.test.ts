import { FLAKY_HOW } from '#/shared';
import { flakyOf, withFlaky } from './flaky-found.ts';

const a = { file: 'src/a.test.ts', how: FLAKY_HOW.passedAlone };
const b = { file: 'src/b.test.ts', how: FLAKY_HOW.failedOnBase };

describe('flakyOf', () => {
  it('adds nothing for no flaky tests', () => {
    expect(flakyOf([])).toEqual({});
  });

  it('names the flaky tests', () => {
    expect(flakyOf([a])).toEqual({ flaky: [a] });
  });
});

describe('withFlaky', () => {
  it('adds the tests not seen yet, once each', () => {
    expect(withFlaky({ seen: [a], found: [a, b] })).toEqual([a, b]);
  });
});
