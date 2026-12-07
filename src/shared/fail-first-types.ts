// How a run's new tests are found and run on the default branch's code, where one must fail.
export interface FailFirst {
  readonly testFiles: readonly string[];
  // Holds {files}, which stands for the test files, quoted.
  readonly testCommand: string;
}

// How many of a run's new test files failed on the default branch's code.
export interface FailFirstResult {
  readonly failed: number;
  readonly total: number;
}
