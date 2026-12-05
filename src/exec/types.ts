// A command, such as git or gh, run with the arguments given. Resolves to its output.
export type Exec = (args: readonly string[]) => Promise<string>;
