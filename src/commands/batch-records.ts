import type { Exec } from '#/exec';
import { queuedRecord } from '#/run-state';
import type { RunBase, RunLineage, RunResume } from '#/shared';

type RecordedJob = Parameters<typeof queuedRecord>[0]['job'];

// The queued record of each job, with what the dashboard shows of its batch.
export const batchRecords = <J extends RecordedJob>({
  jobs,
  run,
}: {
  jobs: readonly J[];
  run: {
    batchId: string;
    pid: number;
    now: string;
    base: RunBase | null;
    merge: boolean;
    budgetMs: number | null;
    lineage: RunLineage | null;
    resume: RunResume | null;
  };
}) => {
  const budgetEndsAt =
    run.budgetMs === null ? null : new Date(Date.parse(run.now) + run.budgetMs).toISOString();
  return jobs.map((job, index) => ({
    job,
    record: queuedRecord({
      job,
      run: {
        batchId: run.batchId,
        pid: run.pid,
        now: run.now,
        base: run.base,
        lineage: run.lineage,
        resume: run.resume,
        batch: { position: index + 1, size: jobs.length, merge: run.merge, budgetEndsAt },
      },
    }),
  }));
};

// What the run's branches start from, so the dashboard can show their work against it.
export const readBase = async (git: Exec): Promise<RunBase | null> => {
  try {
    const [branch, sha] = await Promise.all([
      git(['rev-parse', '--abbrev-ref', 'HEAD']),
      git(['rev-parse', 'HEAD']),
    ]);
    return { branch: branch.trim(), sha: sha.trim() };
  } catch {
    return null;
  }
};
