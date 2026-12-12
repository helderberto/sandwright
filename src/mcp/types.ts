import type { ActionResult, Discarded, StartedRun } from '#/actions';
import type { CheckResult } from '#/doctor';
import type { Exec } from '#/exec';
import type { RunRecord, RunStatus } from '#/shared';
import type { NEEDS_ATTENTION } from './constants.ts';

export interface TextContent {
  readonly type: 'text';
  readonly text: string;
}

export interface ToolResult {
  readonly content: readonly TextContent[];
  readonly structuredContent?: Readonly<Record<string, unknown>>;
  readonly isError?: boolean;
}

// Everything a tool reads from the machine, so each handler runs against fakes.
export interface McpDeps {
  readonly readRuns: () => Promise<readonly RunRecord[]>;
  // The last count lines, masked; null when the log the record names is outside the logs folder.
  readonly readLog: (input: {
    readonly logPath: string;
    readonly count: number;
    // Values to mask besides the token shapes.
    readonly secrets: readonly string[];
  }) => Promise<readonly string[] | null>;
  readonly isDirectory: (path: string) => Promise<boolean>;
  // git, run in the repo given. Rejects when git fails.
  readonly git: (repo: string) => Exec;
  readonly doctor: (repo: string | null) => Promise<readonly CheckResult[]>;
  // The agent's secret values sandwright knows for these repos, only ever to mask them.
  readonly readSecrets: (repos: readonly string[]) => readonly string[];
  // The urls of these repos' closed issues, read from GitHub. A repo whose gh fails adds none.
  readonly readClosedIssues: (repos: readonly string[]) => Promise<readonly string[]>;
}

export type RunFilter = RunStatus | typeof NEEDS_ATTENTION;

export interface ListRunsInput {
  readonly status?: RunFilter;
  readonly repo?: string;
  readonly limit?: number;
}

export interface RunIdInput {
  readonly id: string;
}

export interface ReadLogInput extends RunIdInput {
  readonly lines?: number;
}

export interface GetDiffInput extends RunIdInput {
  readonly maxBytes?: number;
}

export interface DoctorInput {
  readonly repo?: string;
}

export type ToolHandler<Input> = (input: {
  readonly input: Input;
  readonly deps: McpDeps;
}) => Promise<ToolResult>;

export interface BatchIdInput {
  readonly batchId: string;
}

export interface ContinueInput extends RunIdInput {
  readonly iterations?: number;
  readonly note?: string;
}

export interface DiscardInput extends RunIdInput {
  readonly confirm?: boolean;
}

// The actions in #/actions, bound to this machine's state, so each write tool runs against fakes.
export interface McpActions {
  readonly stopRun: (input: { readonly runId: string }) => Promise<ActionResult>;
  readonly stopBatch: (input: BatchIdInput) => Promise<ActionResult>;
  readonly retryRun: (input: { readonly runId: string }) => Promise<ActionResult<StartedRun>>;
  readonly continueRun: (input: {
    readonly runId: string;
    readonly iterations?: number;
    readonly note?: string;
  }) => Promise<ActionResult<StartedRun>>;
  readonly discardRun: (input: {
    readonly runId: string;
    readonly confirm: boolean;
  }) => Promise<ActionResult<Discarded>>;
}

export type WriteToolHandler<Input> = (input: {
  readonly input: Input;
  readonly deps: McpDeps;
  readonly actions: McpActions;
}) => Promise<ToolResult>;
