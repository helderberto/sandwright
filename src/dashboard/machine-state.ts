import type { AccessEvent } from '#/access-log';
import type { BatchQueue } from '#/batch-queue';
import type { BatchFile } from '#/batches';
import type { ReadyCheck } from '#/doctor';
import { projectId, type ProjectStatus } from '#/projects';
import { parseRunArgs } from '#/plan';
import type { FlakySighting, MachineWatch } from '#/run-view';
import type { RunDefaults } from '#/shared';
import type { IssueQueue } from '#/queue';
import type { PlanUsage } from '#/usage';

// What the dashboard shows about the whole machine: the control rail and the About settings.
export interface MachineState {
  // The name the dashboard header shows for the machine it runs on.
  readonly machineName?: string;
  // The palette devices that haven't chosen one start with.
  readonly theme?: string;
  readonly maxAgents: number | null;
  readonly defaults: Partial<RunDefaults>;
  readonly watches: readonly MachineWatch[];
  // What sandwright statusline last recorded, or null when it never has.
  readonly usage: PlanUsage | null;
  // Each repo's agent-ready issues, as a watch or sandwright runs --next last saved them.
  readonly queues: readonly IssueQueue[];
  // The projects sandwright watch covers, each with what its watch does now.
  readonly projects: readonly MachineProject[];
  // Each repo's batches waiting in sandwright queue.
  readonly batchQueues: readonly BatchQueue[];
  // The latest refused remote requests, for the machine view.
  readonly refusals?: readonly AccessEvent[];
  // Each test file a run saw flake, for the Since yesterday strip.
  readonly flaky?: readonly FlakySighting[];
  // The readiness checks failing at the last poll, each with a fixed reason: no paths or titles.
  readonly failing?: readonly ReadyCheck[];
}

export interface MachineProject extends ProjectStatus {
  // Names the project in its pause and resume routes.
  readonly id: string;
}

export const NO_MACHINE_STATE: MachineState = {
  maxAgents: null,
  defaults: {},
  watches: [],
  usage: null,
  queues: [],
  projects: [],
  batchQueues: [],
  refusals: [],
};

// The watch's daily budget is kept only in the arguments it started with.
// Those may lead with the run command, as resume spawns them.
const watchArgs = (batch: BatchFile) => {
  try {
    const argv = batch.argv[0] === 'run' ? batch.argv.slice(1) : batch.argv;
    const args = parseRunArgs({ argv, cwd: batch.cwd });
    return { repo: args.repo, dailyBudgetMs: args.dailyBudgetMs };
  } catch {
    return { repo: batch.cwd, dailyBudgetMs: null };
  }
};

export const machineState = ({
  machineName,
  theme,
  maxAgents,
  defaults,
  batches,
  isAlive,
  usage,
  queues,
  projects = [],
  batchQueues,
  refusals = [],
  flaky = [],
  failing = [],
}: {
  machineName?: string;
  theme?: string;
  maxAgents: number | null;
  defaults: Partial<RunDefaults>;
  batches: readonly BatchFile[];
  isAlive: (pid: number) => boolean;
  usage: PlanUsage | null;
  queues: readonly IssueQueue[];
  projects?: readonly ProjectStatus[];
  batchQueues: readonly BatchQueue[];
  refusals?: readonly AccessEvent[];
  flaky?: readonly FlakySighting[];
  failing?: readonly ReadyCheck[];
}): MachineState => ({
  ...(machineName === undefined ? {} : { machineName }),
  ...(theme === undefined ? {} : { theme }),
  maxAgents,
  defaults,
  watches: batches
    .filter(
      (batch) =>
        batch.options.watch && batch.endedAt === null && !batch.stopped && isAlive(batch.pid),
    )
    .map((batch) => ({ batchId: batch.id, nextCheckAt: batch.nextCheckAt, ...watchArgs(batch) })),
  usage,
  queues,
  projects: projects.map((project) => ({ ...project, id: projectId(project.repo) })),
  batchQueues,
  refusals,
  flaky,
  failing,
});
