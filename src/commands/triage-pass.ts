import type { Exec } from '#/exec';
import { buildJob } from '#/job';
import type { LabelNames } from '#/labels';
import type { Asker, RunPlan, SetupPaths } from '#/shared';
import { formatResult, triageIssues } from '#/triage';

// The agent only reads: it needs no setup, checks or copied files.
const triageJob = ({ plan, paths, stamp }: { plan: RunPlan; paths: SetupPaths; stamp: string }) =>
  buildJob({
    plan: { ...plan, setup: [], checks: [], copyToWorktree: [] },
    brief: 'triage',
    stamp,
    paths,
  });

export const triagePass = async ({
  setup,
  tools,
  options,
}: {
  setup: { plan: RunPlan; paths: SetupPaths; asker: Asker; signal: AbortSignal };
  tools: { gh: Exec; git: Exec; log: (line: string) => void };
  options: {
    trustedAuthors: readonly string[];
    labels: LabelNames;
    dryRun: boolean;
    stamp: string;
  };
}) => {
  const job = triageJob({ plan: setup.plan, paths: setup.paths, stamp: options.stamp });
  const ask = async (prompt: string) => {
    try {
      return await setup.asker({ job, prompt }, setup.signal);
    } finally {
      // Issues go one at a time, so each reuses the branch. It holds no commits.
      await tools.git(['branch', '-D', job.branch]).catch(() => '');
    }
  };
  const results = await triageIssues({
    tools: { gh: tools.gh, ask },
    options: {
      trustedAuthors: options.trustedAuthors,
      labels: options.labels,
      dryRun: options.dryRun,
    },
  });
  results.map(formatResult).forEach((line) => tools.log(line));
  return results;
};
