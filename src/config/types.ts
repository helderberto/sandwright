import type { RunDefaults } from "#shared";

export interface MachineConfig {
  readonly skillsDir?: string;
  readonly defaults: Partial<RunDefaults>;
}

export interface ProjectConfig {
  readonly setup: readonly string[];
  readonly defaults: Partial<RunDefaults>;
}

export interface LoadedConfig {
  readonly machine: MachineConfig;
  readonly project: ProjectConfig;
}
