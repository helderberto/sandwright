import type { SHELLS } from './constants.ts';

export type Shell = (typeof SHELLS)[number];

// What a shell completes after one command: its flags, and run ids when it takes one.
export interface CompletionCommand {
  readonly name: string;
  readonly flags: readonly string[];
  readonly runIds: boolean;
}
