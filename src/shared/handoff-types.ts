import type { EARLIER_END } from './constants.ts';

export type EarlierEnd = (typeof EARLIER_END)[keyof typeof EARLIER_END];

export interface FailedCheckOutput {
  readonly command: string;
  // The end of its output.
  readonly output: string;
}

// What a run's agents hand on, as its record keeps it. Agent text: untrusted, and masked.
export interface RunHandoff {
  readonly note: string;
  // The check that failed the latest pass. Null when none did.
  readonly failedCheck: FailedCheckOutput | null;
}

// What the next agent learns of the run or attempt before it: the note, and why it ended.
export interface Earlier {
  readonly note: string;
  // Null when sandwright doesn't know, such as for a note found on an adopted branch.
  readonly ended: EarlierEnd | null;
  readonly failedCheck: FailedCheckOutput | null;
  // The error that ended it, for a failed run. Null otherwise.
  readonly error: string | null;
  // The agent the run was handed over from, and why it stopped. Absent without a handover.
  readonly from?: { readonly agent: string; readonly reason: string };
}

// Guidance the person running sandwright gave a continue, for the next pass. Their text, not an agent's.
export interface RunNote {
  readonly text: string;
  readonly addedAt: string;
  // The GitHub login whose reply on the issue this is. Untrusted text then, like the issue's.
  readonly from?: string;
}
