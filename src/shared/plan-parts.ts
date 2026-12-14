import type {
  DroppedHostPorts,
  DroppedIokit,
  DroppedMach,
  DroppedNetwork,
  IokitClasses,
  MachNames,
  VmChoice,
} from './host-ports-types.ts';
import type { EvidenceConfig } from './evidence-types.ts';
import type { PlannedStacks } from './stack.ts';

// What a plan and the job built from it both carry.
export interface PlanParts
  extends
    DroppedHostPorts,
    DroppedIokit,
    DroppedMach,
    DroppedNetwork,
    IokitClasses,
    MachNames,
    PlannedStacks,
    VmChoice {
  // A command that photographs the changed pages. Absent when the project has none.
  readonly evidence?: EvidenceConfig;
}
