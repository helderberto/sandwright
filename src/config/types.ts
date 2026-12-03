import type { RunDefaults } from '#/shared';

export interface MachineConfig {
  readonly skillsDir?: string;
  readonly defaults: Partial<RunDefaults>;
}

export interface ProjectConfig {
  readonly setup: readonly string[];
  readonly copyToWorktree: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly defaults: Partial<RunDefaults>;
}

export interface LoadedConfig {
  readonly machine: MachineConfig;
  readonly project: ProjectConfig;
}
