// A command that exited non-zero. Some, such as git merge-tree, still print an answer.
export class ExecError extends Error {
  readonly stdout: string;
  readonly exitCode: number | null;

  constructor({
    message,
    stdout,
    exitCode,
  }: {
    message: string;
    stdout: string;
    exitCode: number | null;
  }) {
    super(message);
    this.name = 'ExecError';
    this.stdout = stdout;
    this.exitCode = exitCode;
  }
}
