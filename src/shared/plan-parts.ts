import type { DroppedHostPorts, VmChoice } from './host-ports-types.ts';
import type { PlannedStacks } from './stack.ts';
import type { Fallback } from './fallback-types.ts';

// What a plan and the job built from it both carry.
export interface PlanParts extends DroppedHostPorts, PlannedStacks, VmChoice {
  // The chain a run hands over along, the run's agent first. Absent when it names no other agent.
  readonly fallback?: Fallback;
}
