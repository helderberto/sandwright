import { claudeCode } from '#/agents';
import type { Exec } from '#/exec';
import { queuedRecord, runOrigin } from '#/run-state';
import type { Job, RunBase, RunBudget, RunLineage, RunResume } from '#/shared';

type RecordedJob = Parameters<typeof queuedRecord>[0]['job'] & Pick<Job, 'pull'>;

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
    budget: RunBudget | null;
    // Started by a watch on its issues, not by name.
    watch: boolean;
    lineage: RunLineage | null;
    resume: RunResume | null;
  };
}) => {
  const budgetEndsAt =
    run.budget === null ? null : new Date(Date.parse(run.now) + run.budget.ms).toISOString();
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
        origin: runOrigin({ job, run }),
        agent: claudeCode.name,
        batch: {
          position: index + 1,
          size: jobs.length,
          merge: run.merge,
          budgetEndsAt,
          budget: run.budget,
        },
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
