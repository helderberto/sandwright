import { basename } from "node:path";
import type { Job, Outcome } from "#shared";

export interface RunReport {
  job: Pick<Job, "brief" | "branch">;
  outcome: Outcome | Error;
}

const status = (outcome: Outcome | Error) => {
  if (outcome instanceof Error) {
    return "failed";
  }
  return outcome.completed ? "done" : "incomplete";
};

const detail = (outcome: Outcome | Error) => {
  if (outcome instanceof Error && outcome.name === "TimeoutError") {
    return "budget exceeded";
  }
  if (outcome instanceof Error) {
    return outcome.message;
  }
  return `${outcome.commits} ${outcome.commits === 1 ? "commit" : "commits"}`;
};

export const formatSummary = (reports: RunReport[]) =>
  reports.map(({ job, outcome }) =>
    [status(outcome).padEnd(10), basename(job.brief), job.branch, detail(outcome)].join("  "),
  );
