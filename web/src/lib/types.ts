export type RunStatus =
  'queued' | 'running' | 'done' | 'incomplete' | 'failed' | 'stopped' | 'interrupted';

export type Sandbox = 'seatbelt' | 'bwrap';

export interface RunIssue {
  readonly number: number;
  readonly title: string;
}

// Mirrors the record `sandwright dashboard` serves; keep it in step with the back end.
export interface RunRecord {
  readonly id: string;
  readonly batchId: string;
  readonly name: string;
  readonly repo: string;
  readonly branch: string;
  readonly brief: string;
  readonly model: string;
  readonly sandbox: Sandbox;
  readonly maxIterations: number;
  readonly issue: RunIssue | null;
  readonly status: RunStatus;
  readonly queuedAt: string;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
  readonly commits: number | null;
  readonly error: string | null;
  readonly prUrl: string | null;
  readonly logPath: string;
  readonly pid: number;
}

export interface RunsPayload {
  readonly runs: readonly RunRecord[];
}

export interface LogPayload {
  readonly lines: readonly string[];
}

export interface HealthPayload {
  readonly ok: true;
  readonly version: string;
}
