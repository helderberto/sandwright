// A kind of project sandwright knows how to set up and check. Built-in stacks and the ones a
// user's config adds share this shape, so a new stack is data.
export interface Stack {
  readonly name: string;
  // File names or globs, such as Cargo.toml or *.csproj, matched against each file's name.
  readonly markers: readonly string[];
  readonly setup: readonly string[];
  readonly checks: readonly string[];
  // Env vars whose value is a folder under the run's box home, given relative to it.
  readonly cache: Readonly<Record<string, string>>;
  // Env vars set as they are, such as a flag.
  readonly env: Readonly<Record<string, string>>;
  // Host folders, as ~/path or absolute, the sandbox reads and never writes.
  readonly toolchainPaths: readonly string[];
  // Env vars that point a version manager at one of the toolchainPaths, as the box's home isn't the host's.
  readonly toolchainEnv: Readonly<Record<string, string>>;
  // Programs the stack needs on the host, for doctor.
  readonly requires: readonly string[];
  readonly installHint: string;
}

// What a plan and a job carry of the stacks. Absent counts as the built-in ones.
export interface PlannedStacks {
  readonly stacks?: readonly Stack[];
}
