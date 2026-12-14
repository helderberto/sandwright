import type { Job } from '#/shared';
import { failFirstSteps } from './fail-first-steps.ts';

const steps = (failFirst: Job['failFirst']) =>
  failFirstSteps({
    job: { failFirst } as Job,
    session: { exec: vi.fn(async () => ({ exitCode: 0, stdout: '', stderr: '' })) },
    base: 'abc',
    context: { signal: new AbortController().signal },
    log: async () => {},
  });

describe('failFirstSteps', () => {
  it('has nothing to do for a job without a fail-first gate', async () => {
    const { flaky, failFirst } = steps(null);

    expect(await flaky({ command: 'npm test', exitCode: 1, output: '' })).toBeNull();
    expect(await failFirst()).toEqual([]);
  });
});
