import type { SANDBOX } from './constants.ts';

export type SandboxKind = (typeof SANDBOX)[keyof typeof SANDBOX];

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
  readonly issues: readonly number[] | null;
}

export interface RunPlan extends RunDefaults {
  readonly briefs: readonly string[];
  readonly repo: string;
  readonly setup: readonly string[];
  readonly copyToWorktree: readonly string[];
  readonly env: Readonly<Record<string, string>>;
}

export interface IssueRef {
  readonly number: number;
  readonly title: string;
}

export interface Job {
  readonly name: string;
  readonly repo: string;
  readonly brief: string;
  readonly branch: string;
  readonly model: string;
  readonly maxIterations: number;
  readonly logPath: string;
  readonly skillsDir: string | null;
  readonly claudeHome: string;
  readonly toolchainMounts: readonly string[];
  readonly setup: readonly string[];
  readonly copyToWorktree: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly sandbox: SandboxKind;
  readonly promptArgs: Readonly<Record<string, string>>;
  readonly issue: IssueRef | null;
}

export interface Outcome {
  readonly commits: number;
  readonly completed: boolean;
}

export type Runner = (job: Job, signal: AbortSignal) => Promise<Outcome>;

export interface ToolchainAccess {
  readonly env: Readonly<Record<string, string>>;
  readonly mounts: readonly string[];
}

export interface SetupPaths {
  readonly skillsDir: string | null;
  readonly claudeHome: string;
  readonly logsDir: string;
  readonly toolchain: ToolchainAccess;
}
