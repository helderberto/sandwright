// A plan limit every batch on the machine waits out, for one agent and login.
export interface Pause {
  readonly since: string;
  // The time the agent said the limit resets, or null when it gave none.
  readonly resetAt: string | null;
  // When runs may go on: the reset time, or the next time one run tries.
  readonly until: string;
}

export interface PauseGate {
  // The shared file under ~/.local/state/sandwright/pauses/.
  readonly path: string;
  readonly intervalMs?: number;
}
