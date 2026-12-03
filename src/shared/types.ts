import type { SANDBOXES } from './constants.js';

export type SandboxKind = (typeof SANDBOXES)[number];

export interface RunDefaults {
  readonly parallel: number;
  readonly budgetMs: number | null;
  readonly sandbox: SandboxKind;
  readonly maxIterations: number;
  readonly model: string;
}

export interface CliArgs {
  readonly briefs: readonly string[];
  readonly repo: string;
  readonly overrides: Partial<RunDefaults>;
}

export interface RunPlan extends RunDefaults {
  readonly briefs: readonly string[];
  readonly repo: string;
  readonly setup: readonly string[];
}

export interface Job {
  readonly name: string;
  readonly repo: string;
  readonly brief: string;
  readonly branch: string;
  readonly model: string;
  readonly maxIterations: number;
  readonly logPath: string;
  readonly skillsDir: string;
  readonly claudeHome: string;
  readonly setup: readonly string[];
  readonly sandbox: SandboxKind;
}

export interface Outcome {
  readonly commits: number;
  readonly completed: boolean;
}

export type Runner = (job: Job, signal: AbortSignal) => Promise<Outcome>;

export interface SetupPaths {
  readonly skillsDir: string;
  readonly claudeHome: string;
  readonly logsDir: string;
}
