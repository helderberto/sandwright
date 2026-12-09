import type { StalePull } from '#/catch-up';
import type { Job } from '#/shared';

export interface BatchCli {
  readonly issues: readonly number[] | null;
  readonly pulls: readonly number[] | null;
  readonly adoptAny: boolean;
  readonly fresh: boolean;
  readonly branch: string | null;
  readonly watch: boolean;
}

export interface BatchDeps {
  readonly planJobs: (input: Omit<BatchCli, 'watch'>) => Promise<readonly Job[]>;
  readonly findStale: () => Promise<readonly StalePull[]>;
  // Continues blocked runs a writer answered: the issues it continued.
  readonly checkReplies: () => Promise<readonly number[]>;
  readonly warn: (message: string) => void;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// An issue batch first catches up the open pull requests the default branch left behind.
// It also continues blocked runs a person answered. A watch does both on each poll instead.
export const planBatch = async ({
  cli,
  deps,
}: {
  cli: BatchCli;
  deps: BatchDeps;
}): Promise<{ jobs: readonly Job[]; stale: readonly StalePull[] }> => {
  if (cli.watch) {
    return { jobs: [], stale: [] };
  }
  const { issues, pulls, adoptAny, branch, fresh } = cli;
  const planned = await deps.planJobs({ issues, pulls, adoptAny, branch, fresh });
  if (issues === null || branch !== null) {
    return { jobs: planned, stale: [] };
  }
  // After planning, so an issue still labelled blocked wasn't read as ready.
  const continued = await deps.checkReplies();
  const jobs = planned.filter((job) => !continued.includes(job.issue?.number ?? -1));
  const found = await deps.findStale().catch((error: unknown) => {
    deps.warn(`Couldn't check open pull requests: ${message(error)}`);
    return [];
  });
  const stale = found.filter(({ pull }) => !jobs.some((job) => job.pull?.number === pull));
  const catchUps =
    stale.length === 0
      ? []
      : await deps.planJobs({
          issues: null,
          pulls: stale.map(({ pull }) => pull),
          adoptAny: false,
          fresh: false,
          branch: null,
        });
  return { jobs: [...jobs, ...catchUps], stale };
};
