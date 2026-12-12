export interface ToolchainAccess {
  readonly env: Readonly<Record<string, string>>;
  readonly mounts: readonly string[];
}

export interface SetupPaths {
  readonly skillsDir: string | null;
  readonly home?: string;
  readonly claudeHome: string;
  readonly logsDir: string;
  readonly toolchain: ToolchainAccess;
}
