import { fakeMcpActions, fakeMcpDeps, fakeRun } from './mcp-fakes.ts';

describe('fakeRun', () => {
  it('builds a finished run, with the overrides given', () => {
    expect(fakeRun({ status: 'failed' })).toMatchObject({
      id: 'sandwright-fix-login-s1',
      status: 'failed',
      commits: 2,
    });
  });
});

describe('fakeMcpDeps', () => {
  it('fails loudly for a dependency a test did not give', () => {
    expect(() => fakeMcpDeps().readRuns()).toThrow('readRuns was not expected in this test');
  });

  it('uses the dependencies given', async () => {
    expect(await fakeMcpDeps({ readRuns: async () => [] }).readRuns()).toEqual([]);
  });
});

describe('fakeMcpActions', () => {
  it('fails loudly for an action a test did not give', () => {
    expect(() => fakeMcpActions().stopRun({ runId: 'r1' })).toThrow(
      'stopRun was not expected in this test',
    );
  });
});
