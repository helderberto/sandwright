import type {
  DroppedHostPorts,
  DroppedMach,
  DroppedNetwork,
  MachNames,
  VmChoice,
} from './host-ports-types.ts';
import type { PlannedStacks } from './stack.ts';

// What a plan and the job built from it both carry.
export interface PlanParts
  extends DroppedHostPorts, DroppedMach, DroppedNetwork, MachNames, PlannedStacks, VmChoice {}
