import { checkName, fetchFailingChecks, isFailed } from './failing-checks.ts';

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

  it('reruns a job cancelled before it started, once, and still reports a real failure', async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      args[0] === 'api' ? JSON.stringify({ steps: 0, attempt: 1 }) : 'boom',
    );
    const unstarted = 'https://github.com/me/app/actions/runs/11/job/33';

    const checks = await fetchFailingChecks({
      gh,
      rollup: [
        { __typename: 'CheckRun', name: 'macos', conclusion: 'CANCELLED', detailsUrl: unstarted },
        { __typename: 'CheckRun', name: 'test', conclusion: 'FAILURE', detailsUrl: JOB_URL },
      ],
    });

    expect(checks).toEqual([{ name: 'test', tail: 'boom' }]);
    expect(gh.mock.calls.filter(([args]) => args[1] === 'rerun')).toEqual([
      [['run', 'rerun', '--job', '33']],
    ]);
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

describe('isFailed', () => {
  it('reads a check run by its conclusion and a commit status by its state', () => {
    expect(isFailed({ __typename: 'CheckRun', conclusion: 'FAILURE' })).toBe(true);
    expect(isFailed({ __typename: 'StatusContext', state: 'ERROR' })).toBe(true);
    expect(isFailed({ __typename: 'CheckRun', conclusion: 'SUCCESS' })).toBe(false);
    expect(isFailed({ __typename: 'CheckRun' })).toBe(false);
  });
});

describe('checkName', () => {
  it('names a check run, a commit status, or a bare check', () => {
    expect(checkName({ __typename: 'CheckRun', name: 'build' })).toBe('build');
    expect(checkName({ __typename: 'StatusContext', context: 'ci/deploy' })).toBe('ci/deploy');
    expect(checkName({ __typename: 'CheckRun' })).toBe('check');
  });
});
