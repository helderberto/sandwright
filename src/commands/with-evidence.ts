import type { Exec } from '#/exec';
import { postEvidence } from '#/issues';
import { runId } from '#/run-state';
import { toError } from '#/shared';
import type { RunReport } from '#/summary';

const settle = <T>(work: Promise<T>) => work.then((value) => value, toError);

// Screenshots go on the pull request once it exists. They never fail the run.
export const withEvidence = async ({
  report,
  gh,
}: {
  report: RunReport;
  gh: Exec;
}): Promise<RunReport> => {
  const images = report.outcome instanceof Error ? [] : (report.outcome.evidence ?? []);
  if (typeof report.pr !== 'string' || images.length === 0) {
    return report;
  }
  const evidence = await settle(
    postEvidence({
      gh,
      run: { pr: report.pr, runId: runId(report.job.branch), images },
    }),
  );
  if (evidence instanceof Error) {
    console.warn(`evidence: ${evidence.message}`);
    return report;
  }
  return evidence.length === 0 ? report : { ...report, evidence };
};
