import { rerunUnstarted } from './rerun-unstarted.ts';

const JOB_URL = 'https://github.com/me/app/actions/runs/11/job/22';
const cancelled = {
  __typename: 'CheckRun',
  name: 'check',
  conclusion: 'CANCELLED',
  detailsUrl: JOB_URL,
};

const fakeGh = (job: { steps: number; attempt: number }) =>
  vi.fn(async (args: readonly string[]) => (args[0] === 'api' ? JSON.stringify(job) : ''));

describe('rerunUnstarted', () => {
  it('reruns a cancelled job that never started a step', async () => {
    const gh = fakeGh({ steps: 0, attempt: 1 });

    await expect(rerunUnstarted({ gh, check: cancelled })).resolves.toBe(true);
    expect(gh).toHaveBeenCalledWith([
      'api',
      'repos/{owner}/{repo}/actions/jobs/22',
      '--jq',
      '{steps: (.steps | length), attempt: .run_attempt}',
    ]);
    expect(gh).toHaveBeenCalledWith(['run', 'rerun', '--job', '22']);
  });

  it('leaves a job already rerun once as failed', async () => {
    const gh = fakeGh({ steps: 0, attempt: 2 });

    await expect(rerunUnstarted({ gh, check: cancelled })).resolves.toBe(false);
    expect(gh).not.toHaveBeenCalledWith(['run', 'rerun', '--job', '22']);
  });

  it('leaves a job cancelled mid-run as failed', async () => {
    const gh = fakeGh({ steps: 3, attempt: 1 });

    await expect(rerunUnstarted({ gh, check: cancelled })).resolves.toBe(false);
    expect(gh).toHaveBeenCalledTimes(1);
  });

  it('leaves a real failure as failed without asking GitHub', async () => {
    const gh = fakeGh({ steps: 0, attempt: 1 });

    await expect(
      rerunUnstarted({ gh, check: { ...cancelled, conclusion: 'FAILURE' } }),
    ).resolves.toBe(false);
    expect(gh).not.toHaveBeenCalled();
  });

  it('leaves a cancelled check outside Actions as failed', async () => {
    const gh = fakeGh({ steps: 0, attempt: 1 });

    await expect(
      rerunUnstarted({ gh, check: { ...cancelled, detailsUrl: 'https://ci.example/1' } }),
    ).resolves.toBe(false);
    expect(gh).not.toHaveBeenCalled();
  });

  it('leaves the check failed when GitHub cannot say', async () => {
    const gh = vi.fn(async () => {
      throw new Error('not found');
    });

    await expect(rerunUnstarted({ gh, check: cancelled })).resolves.toBe(false);
  });
});
