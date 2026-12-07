import type { PlanLimit } from './types.ts';

// A runner throws this when the agent stopped at its plan limit, so the run pauses, not fails.
export class PlanLimitError extends Error {
  readonly resetAt: string | null;

  constructor(limit: PlanLimit) {
    super('Plan limit reached');
    this.name = 'PlanLimitError';
    this.resetAt = limit.resetAt;
  }
}
