import type { Usage } from '#/shared';

export interface Pass {
  readonly iterations: number;
  readonly commits: number;
  readonly completed: boolean;
  readonly usage?: Usage;
  // A change to a guarded path the agent proposed in its final message.
  readonly proposal?: string | null;
}

// The part of a sandbox the loop needs: an agent pass, and a command run in the same sandbox.
export interface CheckSession {
  readonly run: (input: { prompt: string; maxIterations: number }) => Promise<Pass>;
  readonly exec: (command: string) => Promise<{ exitCode: number; output: string }>;
  // The diff of what the agent committed on its branch.
  readonly diff: () => Promise<string>;
  // What a read-only reviewer printed about the branch.
  readonly review: (proposal: string | null) => Promise<string>;
  // The run's new and changed test files, each run on the default branch's code.
  readonly failFirst: () => Promise<readonly TestOnBase[]>;
}

export interface TestOnBase {
  readonly file: string;
  readonly failed: boolean;
}
