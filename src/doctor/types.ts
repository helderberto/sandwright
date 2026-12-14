import type { MachineConfig, ProjectConfig } from '#/config';
import type { PlanUsage } from '#/usage';
import type { CHECK_STATUS } from './constants.ts';

export type CheckStatus = (typeof CHECK_STATUS)[keyof typeof CHECK_STATUS];

export interface CheckResult {
  readonly id: string;
  readonly label: string;
  readonly status: CheckStatus;
  readonly detail: string;
  readonly fix: string | null;
}

export interface ExecResult {
  readonly ok: boolean;
  readonly stdout: string;
  // The first line of stderr, or of the error. Empty when the command succeeded.
  readonly error: string;
  // The binary isn't installed.
  readonly missing: boolean;
}

export type DoctorExec = (input: {
  readonly bin: string;
  readonly args: readonly string[];
  readonly cwd?: string;
}) => Promise<ExecResult>;

export type EnvSource = Readonly<Record<string, string | undefined>>;

// Everything a check reads from the machine, so each check can run against fakes.
export interface DoctorDeps {
  readonly exec: DoctorExec;
  readonly exists: (path: string) => Promise<boolean>;
  readonly isDirectory: (path: string) => Promise<boolean>;
  readonly fileMode: (path: string) => Promise<number | null>;
  // A file's text, or null when it can't be read.
  readonly readText: (path: string) => Promise<string | null>;
  readonly ensureWritableDir: (path: string) => Promise<void>;
  readonly readEnvFile: (path: string) => EnvSource;
  readonly readEngines: () => Promise<string | null>;
  readonly loadMachineConfig: (path: string) => Promise<MachineConfig>;
  readonly loadProjectConfig: (repo: string) => Promise<ProjectConfig>;
  readonly checkCopyPaths: (input: { repo: string; paths: readonly string[] }) => Promise<void>;
  readonly findBriefs: (repo: string) => Promise<readonly string[]>;
  // The tools in the repo whose tests start local servers, such as Gradle.
  readonly findServerTests: (repo: string) => Promise<readonly string[]>;
  // The repo's file paths, for finding its stacks.
  readonly listFiles: (repo: string) => Promise<readonly string[]>;
  readonly countLeftoverWorktrees: (input: { repo: string; runsDir: string }) => Promise<number>;
  readonly readUsage: (path: string) => Promise<PlanUsage | null>;
}

export interface DoctorPaths {
  readonly home: string;
  readonly configFile: string;
  readonly envFile: string;
  readonly logsDir: string;
  readonly runsDir: string;
  readonly controlDir: string;
  readonly distDir: string;
  readonly usageFile: string;
}

export interface DoctorFacts {
  readonly platform: NodeJS.Platform;
  readonly uid: number | null;
  readonly user: string;
  // A Linux host with no display: a server.
  readonly headless: boolean;
  readonly nodeVersion: string;
  readonly cores: number;
  readonly memoryMb: number;
  readonly hostEnv: EnvSource;
  readonly paths: DoctorPaths;
  // The repo to check, or null outside one.
  readonly repo: string | null;
  readonly timeoutMs: number;
  readonly now: Date;
}

export interface DoctorArgs {
  readonly repo: string | null;
  readonly json: boolean;
}

export type MachineLoad =
  | { readonly found: boolean; readonly config: MachineConfig; readonly error: null }
  | { readonly found: boolean; readonly config: null; readonly error: string };

// What a monitor reads, so names and reasons never carry a repo path or an issue title.
export interface ReadyCheck {
  readonly name: string;
  readonly ok: boolean;
  readonly reason: string;
}

export interface Readiness {
  readonly ok: boolean;
  readonly checks: readonly ReadyCheck[];
}
