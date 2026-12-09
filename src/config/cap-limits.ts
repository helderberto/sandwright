import type { RunDefaults } from '#/shared';

type Limits = Pick<RunDefaults, 'cpuQuota' | 'memoryMb'>;

interface Capped {
  readonly limits: Limits;
  readonly notes: readonly string[];
}

interface Pair {
  readonly machine: number | undefined;
  readonly project: number | undefined;
}

const lower = ({ machine, project }: Pair): number | undefined => {
  if (machine === undefined || project === undefined) {
    return machine ?? project;
  }
  return Math.min(machine, project);
};

const raised = ({ machine, project }: Pair): boolean =>
  machine !== undefined && project !== undefined && project > machine;

// The machine's limits are a ceiling: a project may lower them, never raise them.
export const capLimits = ({ machine, project }: { machine: Limits; project: Limits }): Capped => {
  const cpu = { machine: machine.cpuQuota, project: project.cpuQuota };
  const memory = { machine: machine.memoryMb, project: project.memoryMb };
  const cpuQuota = lower(cpu);
  const memoryMb = lower(memory);
  return {
    limits: {
      ...(cpuQuota === undefined ? {} : { cpuQuota }),
      ...(memoryMb === undefined ? {} : { memoryMb }),
    },
    notes: [
      ...(raised(cpu)
        ? [
            `The project asks for cpuQuota ${project.cpuQuota}, above the machine ceiling: capped to ${cpuQuota}.`,
          ]
        : []),
      ...(raised(memory)
        ? [
            `The project asks for memoryMax ${project.memoryMb}M, above the machine ceiling: capped to ${memoryMb}M.`,
          ]
        : []),
    ],
  };
};
