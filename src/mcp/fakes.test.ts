import { fakeDeps, fakeRun } from './fakes.ts';

describe('fakeRun', () => {
  it('builds a finished run, with the overrides given', () => {
    expect(fakeRun({ status: 'failed' })).toMatchObject({
      id: 'sandwright-fix-login-s1',
      status: 'failed',
      commits: 2,
    });
  });
});

describe('fakeDeps', () => {
  it('fails loudly for a dependency a test did not give', () => {
    expect(() => fakeDeps().readRuns()).toThrow('readRuns was not expected in this test');
  });

  it('uses the dependencies given', async () => {
    expect(await fakeDeps({ readRuns: async () => [] }).readRuns()).toEqual([]);
  });
});
