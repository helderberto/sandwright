// One batch waiting in a repo's queue: the sandwright arguments that run it.
export interface QueuedBatch {
  readonly id: string;
  readonly repo: string;
  readonly argv: readonly string[];
  readonly addedAt: string;
}

// A repo's waiting batches, next first, and the pid of the runner working through them.
export interface BatchQueue {
  readonly repo: string;
  readonly runner: number | null;
  readonly batches: readonly QueuedBatch[];
}

export type LockResult = { readonly ok: true } | { readonly ok: false; readonly pid: number };

// What the queue runner reaches outside itself, so tests can fake each one.
export interface QueueRunnerDeps {
  // The oldest batch still queued, or null once the queue is empty.
  readonly next: () => Promise<QueuedBatch | null>;
  readonly remove: (id: string) => Promise<void>;
  readonly updateDefault: () => Promise<void>;
  // Runs sandwright with these arguments and resolves when it exits.
  readonly runForeground: (argv: readonly string[]) => Promise<void>;
  // Starts sandwright continue: the pid of the detached run it starts, or null if it refused.
  readonly startDetached: (argv: readonly string[]) => Promise<number | null>;
  readonly isAlive: (pid: number) => boolean;
  readonly sleep: (ms: number) => Promise<void>;
  readonly log: (line: string) => void;
}

// What sandwright queue was asked to do, for the repo whose queue it is.
export type QueueArgs =
  | { readonly action: 'list' | 'run'; readonly repo: string }
  | { readonly action: 'add'; readonly repo: string; readonly argv: readonly string[] }
  | { readonly action: 'rm'; readonly repo: string; readonly id: string };
