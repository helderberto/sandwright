import type { Pause } from '#/pause';
import type { IssueQueue } from '#/queue';
import {
  explainError,
  RUN_STATUS,
  shortRunId,
  triageRuns,
  type RunPhase,
  type RunRecord,
  type RunStatus,
} from '#/shared';
import type { PlanUsage } from '#/usage';

export interface StatusMachine {
  readonly maxAgents: number | null;
  readonly usage: PlanUsage | null;
  readonly queues: readonly IssueQueue[];
  readonly pauses: readonly Pause[];
  readonly dashboardUrl: string | null;
}

export interface RunningRun {
  readonly id: string;
  readonly shortId: string;
  readonly task: string;
  readonly repo: string;
  readonly phase: RunPhase | null;
  readonly phaseDetail: string | null;
  readonly startedAt: string | null;
}

export interface RunNeedingYou {
  readonly id: string;
  readonly shortId: string;
  readonly task: string;
  readonly repo: string;
  readonly status: RunStatus;
  readonly cause: string;
}

// sandwright status --json prints this shape.
export interface StatusReport {
  readonly running: readonly RunningRun[];
  readonly needsYou: readonly RunNeedingYou[];
  readonly queues: readonly IssueQueue[];
  readonly limits: {
    readonly maxAgents: number | null;
    readonly running: number;
    readonly pausedUntil: string | null;
  };
  readonly usage: PlanUsage | null;
  readonly dashboardUrl: string | null;
}

const task = (record: RunRecord) =>
  record.issue === null ? record.name : `#${record.issue.number}`;

const base = (record: RunRecord) => ({
  id: record.id,
  shortId: shortRunId(record.id),
  task: task(record),
  repo: record.repo,
});

const cause = (record: RunRecord) =>
  record.error === null
    ? record.status
    : explainError({ error: record.error, budget: record.batch?.budget, prUrl: record.prUrl })
        .title;

const latestUntil = (pauses: readonly Pause[]) =>
  pauses
    .map(({ until }) => until)
    .toSorted()
    .at(-1) ?? null;

// What sandwright status shows: one read of the run state and the machine, changing nothing.
export const statusReport = ({
  records,
  machine,
}: {
  records: readonly RunRecord[];
  machine: StatusMachine;
}): StatusReport => {
  const triage = triageRuns({ runs: records });
  const running = records.filter(({ status }) => status === RUN_STATUS.running);
  return {
    running: running.map((record) => ({
      ...base(record),
      phase: record.phase,
      phaseDetail: record.phaseDetail,
      startedAt: record.startedAt,
    })),
    needsYou: records
      .filter(({ id }) => triage.get(id)?.attention === true)
      .map((record) => ({ ...base(record), status: record.status, cause: cause(record) })),
    queues: machine.queues,
    limits: {
      maxAgents: machine.maxAgents,
      running: running.length,
      pausedUntil: latestUntil(machine.pauses),
    },
    usage: machine.usage,
    dashboardUrl: machine.dashboardUrl,
  };
};
