import { runRecord } from '#/test-support';
import { cantGoOn } from './cant-go-on.ts';

describe('cantGoOn', () => {
  it.each([
    ['failed', null],
    ['incomplete', null],
    ['incomplete', 'Review not passed'],
    ['done', 'Not published: it changes .github/'],
  ] as const)('is true for a %s run with error %s', (status, error) => {
    expect(cantGoOn(runRecord({ status, error }))).toBe(true);
  });

  it.each(['done', 'running', 'stopped', 'interrupted'] as const)(
    'is false for a %s run without an error',
    (status) => {
      expect(cantGoOn(runRecord({ status, error: null }))).toBe(false);
    },
  );
});
