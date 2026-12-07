import { fakeExec } from '#/test-support';
import { fetchFailedCheckNames } from './failed-check-names.ts';

const VIEW = 'pr view 12 --json statusCheckRollup';

describe('fetchFailedCheckNames', () => {
  it('names the check runs and statuses that failed', async () => {
    const gh = fakeExec({
      [VIEW]: JSON.stringify({
        statusCheckRollup: [
          { __typename: 'CheckRun', name: 'test', conclusion: 'FAILURE' },
          { __typename: 'CheckRun', name: 'lint', conclusion: 'SUCCESS' },
          { __typename: 'StatusContext', context: 'ci/deploy', state: 'ERROR' },
        ],
      }),
    });

    await expect(fetchFailedCheckNames({ gh, number: 12 })).resolves.toEqual(['test', 'ci/deploy']);
  });

  it('finds none on a pull request without checks', async () => {
    const gh = fakeExec({ [VIEW]: JSON.stringify({ statusCheckRollup: null }) });

    await expect(fetchFailedCheckNames({ gh, number: 12 })).resolves.toEqual([]);
  });
});
