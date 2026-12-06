import type { RunDefaults } from '#/shared';

export interface MachineConfig {
  readonly skillsDir?: string;
  // Keep the machine from sleeping while a batch runs. Unset means yes.
  readonly keepAwake?: boolean;
  readonly defaults: Partial<RunDefaults>;
}

export interface ProjectConfig {
  readonly setup: readonly string[];
  readonly checks: readonly string[];
  readonly copyToWorktree: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly defaults: Partial<RunDefaults>;
}

export interface LoadedConfig {
  readonly machine: MachineConfig;
  readonly project: ProjectConfig;
}
