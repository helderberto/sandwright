import { takeMainChanges } from '#/main-notes';
import { fakeExec, it, runRecord } from '#/test-support';
import { tellRunningRuns } from './tell-running-runs.ts';

const PULL = 'https://github.com/me/app/pull/9';
const view = JSON.stringify({ title: 'Rename load', files: [{ path: 'a.ts' }, { path: 'b.ts' }] });
const answers = { [`pr view ${PULL} --json title,files`]: view };
const change = { pr: PULL, title: 'Rename load', files: ['a.ts', 'b.ts'] };

const merged = runRecord({ id: 'run-merged', branch: 'sandwright/merged', status: 'done' });
const waiting = runRecord({ id: 'run-waiting', branch: 'sandwright/waiting', status: 'running' });
const other = runRecord({
  id: 'run-other',
  branch: 'sandwright/other',
  status: 'running',
  repo: '/home/me/elsewhere',
});
const finished = runRecord({ id: 'run-finished', branch: 'sandwright/finished', status: 'done' });
const mergedItself = runRecord({
  id: 'run-itself',
  branch: 'sandwright/itself',
  status: 'running',
});

describe('tellRunningRuns', () => {
  it('leaves the changed files for each running run of the repo', async ({ tempDir }) => {
    const gh = fakeExec(answers);

    await tellRunningRuns({
      gh,
      dir: tempDir,
      records: async () => [merged, waiting, other, finished],
      merged: { job: { repo: merged.repo, branch: merged.branch }, pr: PULL },
    });

    await expect(takeMainChanges({ dir: tempDir, runId: 'run-waiting' })).resolves.toEqual([
      change,
    ]);
    await expect(takeMainChanges({ dir: tempDir, runId: 'run-other' })).resolves.toEqual([]);
    await expect(takeMainChanges({ dir: tempDir, runId: 'run-finished' })).resolves.toEqual([]);
  });

  it('does not tell the run that merged', async ({ tempDir }) => {
    const gh = fakeExec(answers);

    await tellRunningRuns({
      gh,
      dir: tempDir,
      records: async () => [mergedItself],
      merged: { job: { repo: mergedItself.repo, branch: mergedItself.branch }, pr: PULL },
    });

    await expect(takeMainChanges({ dir: tempDir, runId: 'run-itself' })).resolves.toEqual([]);
  });
});
