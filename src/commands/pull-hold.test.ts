import type { Job } from '#/shared';
import { runRecord } from '#/test-support';
import { pullHold, pullHoldFor } from './pull-hold.ts';

const jobFor = (number: number, areas: readonly string[]) =>
  ({ issue: { number, title: `Issue ${number}`, areas } }) as Job;

const pull = (number: number, branch: string) => ({
  number: number + 1000,
  url: `https://github.com/o/r/pull/${number + 1000}`,
  branch,
  issues: [number],
});

const made = runRecord({
  branch: 'sandwright/10-dash-s1',
  issue: { number: 10, title: 'Dash', areas: ['dashboard'] },
});

describe('pullHold', () => {
  it('holds a run whose area an open sandwright pull request holds', () => {
    expect(
      pullHold({
        job: jobFor(11, ['dashboard', 'hooks']),
        pulls: [pull(10, 'sandwright/10-dash-s1')],
        records: [made],
      }),
    ).toEqual({ reason: 'pull', area: 'dashboard', pull: 1010 });
  });

  it('lets a run in another area start', () => {
    expect(
      pullHold({
        job: jobFor(11, ['hooks']),
        pulls: [pull(10, 'sandwright/10-dash-s1')],
        records: [made],
      }),
    ).toBeNull();
  });

  it("never holds a run for a person's pull request", () => {
    expect(
      pullHold({
        job: jobFor(11, ['dashboard']),
        pulls: [pull(10, 'feature/dash'), pull(12, 'sandwright/by-hand')],
        records: [made, runRecord({ branch: 'feature/dash', issue: made.issue })],
      }),
    ).toBeNull();
  });

  it('never holds a run for the pull request that closes its own issue', () => {
    expect(
      pullHold({
        job: jobFor(10, ['dashboard']),
        pulls: [pull(10, 'sandwright/10-dash-s1')],
        records: [made],
      }),
    ).toBeNull();
  });

  it('never holds a run without areas', () => {
    expect(
      pullHold({
        job: jobFor(11, []),
        pulls: [pull(10, 'sandwright/10-dash-s1')],
        records: [made],
      }),
    ).toBeNull();
  });
});

describe('pullHoldFor', () => {
  const raw = (headRefName: string) => ({
    number: 1010,
    url: 'https://github.com/o/r/pull/1010',
    headRefName,
    state: 'OPEN',
    isDraft: false,
    isCrossRepository: false,
    closingIssuesReferences: [{ number: 10 }],
  });

  it('reads the open pull requests each time, so a merged one stops holding', async () => {
    const gh = vi
      .fn<(args: readonly string[]) => Promise<string>>()
      .mockResolvedValueOnce(JSON.stringify([raw('sandwright/10-dash-s1')]))
      .mockResolvedValueOnce('[]');
    const hold = pullHoldFor({ gh, current: 'sandwright/', records: async () => [made] });
    expect(await hold(jobFor(11, ['dashboard']))).toEqual({
      reason: 'pull',
      area: 'dashboard',
      pull: 1010,
    });
    expect(await hold(jobFor(11, ['dashboard']))).toBeNull();
  });
});
