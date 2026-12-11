import type { AgentName } from '#/shared';

// What the record keeps of a handover. The tracker adds when, and the pass count.
export interface Handover {
  readonly from: AgentName;
  readonly to: AgentName;
  readonly reason: string;
  readonly model: string;
}
