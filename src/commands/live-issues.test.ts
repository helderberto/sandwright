import { runRecord } from '#/test-support';
import { liveIssues } from './live-issues.ts';

const issue = (number: number) => ({ number, title: `Issue ${number}` });

describe('liveIssues', () => {
  it('lists the issues of live runs in this repo from other batches', async () => {
    const records = async () => [
      runRecord({ repo: '/r', batchId: 'other', status: 'queued', issue: issue(1) }),
      runRecord({ repo: '/r', batchId: 'other', status: 'running', issue: issue(2) }),
      runRecord({ repo: '/r', batchId: 'other', status: 'paused', issue: issue(3) }),
      runRecord({ repo: '/r', batchId: 'other', status: 'stopped', issue: issue(4) }),
      runRecord({ repo: '/r', batchId: 'mine', status: 'running', issue: issue(5) }),
      runRecord({ repo: '/elsewhere', batchId: 'other', status: 'running', issue: issue(6) }),
      runRecord({ repo: '/r', batchId: 'other', status: 'running', issue: null }),
    ];

    expect(await liveIssues({ records, repo: '/r', batchId: 'mine' })).toEqual([1, 2, 3]);
  });
});
