import { disagreementQuestion, type RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { afterPlanLimit, carriedJobs, earlierFor } from './earlier-for.ts';

const handoff = { note: 'Next: the flag.', failedCheck: null };
const job = { branch: 'sandwright/fix-login-20261207-1900', pull: null };
const pull = {
  number: 12,
  url: 'https://github.com/o/r/pull/12',
  branch: 'sandwright/fix-login-s1',
};

const reading = (records: Readonly<Record<string, RunRecord>>) =>
  vi.fn(async (id: string) => records[id] ?? null);

describe('earlierFor', () => {
  it.each(['continue', 'retry'] as const)(
    'carries on from the run a %s started from, resume included',
    async (kind) => {
      const read = reading({
        'sandwright-fix-login-s1': runRecord({ status: 'stopped', handoff }),
      });

      const earlier = await earlierFor({
        job,
        lineage: { kind, runId: 'sandwright-fix-login-s1' },
        read,
      });

      expect(earlier).toMatchObject({ note: 'Next: the flag.', ended: 'stopped' });
    },
  );

  it('carries on from the interrupted run a resume continues, saying sandwright restarted', async () => {
    const read = reading({
      'sandwright-fix-login-s1': runRecord({ status: 'interrupted', handoff }),
    });

    const earlier = await earlierFor({
      job,
      lineage: { kind: 'continue', runId: 'sandwright-fix-login-s1' },
      read,
    });

    expect(earlier).toMatchObject({ note: 'Next: the flag.', ended: 'restart' });
  });

  it('carries on from the record of the pull request it adopts', async () => {
    const read = reading({
      'sandwright-fix-login-s1': runRecord({ status: 'done', handoff }),
    });

    const earlier = await earlierFor({ job: { branch: pull.branch, pull }, lineage: null, read });

    expect(read).toHaveBeenCalledWith('sandwright-fix-login-s1');
    expect(earlier).toMatchObject({ note: 'Next: the flag.', ended: 'done' });
  });

  it("carries nothing for an adopted pull request sandwright didn't make", async () => {
    const earlier = await earlierFor({
      job: { branch: pull.branch, pull },
      lineage: null,
      read: reading({}),
    });

    expect(earlier).toBeUndefined();
  });

  it('carries nothing for a fresh run', async () => {
    const read = reading({});

    await expect(earlierFor({ job, lineage: null, read })).resolves.toBeUndefined();
    expect(read).not.toHaveBeenCalled();
  });
});

describe('carriedJobs', () => {
  it("gives a continued run's jobs the run's last findings and what it left", async () => {
    const findings = [{ file: 'src/a.ts', line: 1, problem: 'Off by one' }];
    const read = reading({
      'sandwright-fix-login-s1': runRecord({
        status: 'incomplete',
        error: 'Review not passed',
        handoff,
        reviews: [{ round: 1, at: '2026-12-07T19:00:00.000Z', verdict: 'changes', findings }],
      }),
    });

    const [carried] = await carriedJobs({
      jobs: [job],
      lineage: { kind: 'continue', runId: 'sandwright-fix-login-s1' },
      read,
    });

    expect(carried).toMatchObject({
      findings,
      earlier: { note: 'Next: the flag.', ended: 'review-not-passed' },
    });
  });

  it("gives a continued run's jobs the note sandwright continue left on its record", async () => {
    const note = { text: 'The fixture is stale.', addedAt: '2026-12-07T19:30:00.000Z' };
    const read = reading({ 'sandwright-fix-login-s1': runRecord({ status: 'incomplete', note }) });

    const [carried] = await carriedJobs({
      jobs: [job],
      lineage: { kind: 'continue', runId: 'sandwright-fix-login-s1' },
      read,
    });

    expect(carried).toMatchObject({ note });
  });

  it('gives a run continued after a disagreement the decision its note makes', async () => {
    const note = { text: "Keep the author's approach.", addedAt: '2026-12-07T19:30:00.000Z' };
    const read = reading({
      'sandwright-fix-login-s1': runRecord({
        status: 'blocked',
        error: disagreementQuestion({ findings: [], replies: [], asked: [] }),
        note,
      }),
    });

    const [carried] = await carriedJobs({
      jobs: [job],
      lineage: { kind: 'continue', runId: 'sandwright-fix-login-s1' },
      read,
    });

    expect(carried).toMatchObject({ decision: { kind: 'keep-author', text: note.text } });
  });

  it("gives an ordinary blocked run's note no decision", async () => {
    const note = { text: 'Use blue.', addedAt: '2026-12-07T19:30:00.000Z' };
    const read = reading({
      'sandwright-fix-login-s1': runRecord({ status: 'blocked', error: 'Which color?', note }),
    });

    const [carried] = await carriedJobs({
      jobs: [job],
      lineage: { kind: 'continue', runId: 'sandwright-fix-login-s1' },
      read,
    });

    expect(carried).not.toHaveProperty('decision');
  });

  it("doesn't give a retry the note, which was for the run's own next pass", async () => {
    const note = { text: 'The fixture is stale.', addedAt: '2026-12-07T19:30:00.000Z' };
    const read = reading({ 'sandwright-fix-login-s1': runRecord({ status: 'failed', note }) });

    const [carried] = await carriedJobs({
      jobs: [job],
      lineage: { kind: 'retry', runId: 'sandwright-fix-login-s1' },
      read,
    });

    expect(carried).not.toHaveProperty('note');
  });

  it('leaves a fresh job as it was, with no findings', async () => {
    await expect(carriedJobs({ jobs: [job], lineage: null, read: reading({}) })).resolves.toEqual([
      { ...job, findings: [] },
    ]);
  });
});

describe('afterPlanLimit', () => {
  it('says the plan limit ended the last attempt, keeping the carried note', () => {
    const earlier = { note: 'Next.', ended: 'stopped' as const, failedCheck: null, error: null };

    expect(afterPlanLimit({ ...job, earlier }).earlier).toEqual({
      ...earlier,
      ended: 'plan-limit',
    });
  });
});
