import { fetchFailingChecks } from './failing-checks.ts';

const JOB_URL = 'https://github.com/me/app/actions/runs/11/job/22';

describe('fetchFailingChecks', () => {
  it('gives each failing check the tail of its failed log', async () => {
    const log = Array.from({ length: 60 }, (_, i) => `line ${i + 1}`).join('\n');
    const gh = vi.fn(async () => `${log}\n`);

    const checks = await fetchFailingChecks({
      gh,
      rollup: [
        { __typename: 'CheckRun', name: 'test', conclusion: 'FAILURE', detailsUrl: JOB_URL },
        { __typename: 'CheckRun', name: 'lint', conclusion: 'SUCCESS', detailsUrl: JOB_URL },
        { __typename: 'StatusContext', context: 'ci/old', state: 'SUCCESS', targetUrl: '' },
      ],
    });

    expect(checks).toEqual([
      { name: 'test', tail: expect.stringMatching(/^line 11\n.*line 60$/s) },
    ]);
    expect(gh).toHaveBeenCalledWith(['run', 'view', '--job', '22', '--log-failed']);
  });

  it('points to the page of a check whose log it cannot read', async () => {
    const gh = vi.fn(async () => {
      throw new Error('log expired');
    });

    const checks = await fetchFailingChecks({
      gh,
      rollup: [
        { __typename: 'CheckRun', name: 'test', conclusion: 'TIMED_OUT', detailsUrl: JOB_URL },
        {
          __typename: 'StatusContext',
          context: 'deploy',
          state: 'ERROR',
          targetUrl: 'https://ci.example/1',
        },
      ],
    });

    expect(checks).toEqual([
      { name: 'test', tail: `No log: see ${JOB_URL}` },
      { name: 'deploy', tail: 'No log: see https://ci.example/1' },
    ]);
    expect(gh).toHaveBeenCalledTimes(1);
  });
});
