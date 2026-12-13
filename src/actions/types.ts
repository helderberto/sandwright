import type { Exec } from '#/exec';
import type { RunLineage, RunRecord } from '#/shared';
import type { ACTION } from './constants.ts';

export type ActionName = (typeof ACTION)[keyof typeof ACTION];

// Expected refusals come back as values, never as thrown errors.
export type ActionResult<Extra extends object = Readonly<Record<never, never>>> =
  | ({ readonly ok: true; readonly message: string } & Readonly<Extra>)
  | { readonly ok: false; readonly reason: string };

export interface StartedRun {
  // The new sandwright run process.
  readonly pid: number;
  // Where that process writes its own output, before its jobs have logs of their own.
  readonly logPath: string;
}

// How a started run's first moments went: queued, failed with why, or still preparing.
export type StartOutcome =
  | { readonly kind: 'queued' }
  | { readonly kind: 'failed'; readonly reason: string }
  | { readonly kind: 'preparing' };

export interface Discarded {
  // False when only previewed: confirm wasn't given.
  readonly applied: boolean;
  // Commits on the branch that the default branch doesn't have, one line each.
  readonly commits: readonly string[];
}

export interface SpawnRunInput {
  readonly repo: string;
  readonly argv: readonly string[];
  readonly logPath: string;
  // The start lock the new run releases once it has queued its record.
  readonly startLock: string;
  // Null for a run that comes from no other run, such as a restarted watch.
  readonly lineage: RunLineage | null;
  // More variables for the new run, such as how sandwright resume started it.
  readonly env?: Readonly<Record<string, string>>;
}

// What ps says of a pid. Unverifiable: ps is missing, or failed while the process is alive.
export type ProcessInfo =
  | { readonly kind: 'unverifiable' }
  | { readonly kind: 'gone' }
  | { readonly kind: 'found'; readonly command: string; readonly startedAt: Date | null };

// Everything an action touches outside itself, so each can be tested against fakes.
export interface ActionDeps {
  readonly logsDir: string;
  // Fresh from disk, with a run whose process is gone read as interrupted.
  readonly readRecord: (id: string) => Promise<RunRecord | null>;
  readonly readRecords: () => Promise<readonly RunRecord[]>;
  readonly removeRecord: (id: string) => Promise<void>;
  readonly writeRecord: (record: RunRecord) => Promise<void>;
  // Edits the run's comment on its issue to say it was resolved, or discarded. Never throws.
  readonly endComment: (input: { record: RunRecord; discarded?: boolean }) => Promise<void>;
  readonly requestStop: (id: string) => Promise<void>;
  readonly inspectProcess: (pid: number) => Promise<ProcessInfo>;
  readonly git: (repo: string) => Exec;
  readonly spawnRun: (input: SpawnRunInput) => Promise<number>;
  // Takes the start lock for a run id: its path, or null when another start holds it.
  readonly lockStart: (runId: string) => Promise<string | null>;
  readonly unlockStart: (path: string) => Promise<void>;
  // Notes the spawned run's pid in its lock, so a lock whose run died counts as free.
  readonly recordStartPid: (input: { path: string; pid: number }) => Promise<void>;
  // Waits to learn whether the run holding the lock queued, failed, or is still preparing.
  readonly awaitStart: (input: {
    lock: string;
    pid: number;
    logPath: string;
  }) => Promise<StartOutcome>;
  // Opens the run's pull request as it is, without merging: its url.
  readonly publishRun: (record: RunRecord) => Promise<string>;
  // Takes the run's pull request out of draft, or closes it. Throws when GitHub refuses.
  readonly changePull: (input: { record: RunRecord; change: 'ready' | 'close' }) => Promise<void>;
  // Opens the fix issue for what a person found failing on the run's follow-up: its url.
  readonly openFix: (record: RunRecord, note: string) => Promise<string>;
  readonly fileExists: (path: string) => boolean;
  readonly now: () => Date;
}

// The runs sandwright resolve --batch or --failed-before picks.
export type ResolveSelection = { readonly batchId: string } | { readonly failedBefore: Date };

export interface ControlRequest {
  readonly action: 'stop';
  readonly requestedAt: string;
}
