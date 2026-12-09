export const TEST_RUN = {
  passed: 'passed',
  failed: 'failed',
  unloadable: 'unloadable',
} as const;

export type TestRun = (typeof TEST_RUN)[keyof typeof TEST_RUN];

interface Report {
  readonly testResults: readonly {
    readonly assertionResults?: readonly { readonly status?: string }[];
  }[];
}

const isReport = (value: unknown): value is Report =>
  typeof value === 'object' &&
  value !== null &&
  'testResults' in value &&
  Array.isArray(value.testResults);

const parseReport = (stdout: string): Report | null => {
  const start = stdout.indexOf('{');
  const end = stdout.lastIndexOf('}');
  if (start === -1 || end < start) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(stdout.slice(start, end + 1));
    return isReport(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

// Reads a test command's result. Vitest's and Jest's JSON reports tell an assertion failure
// from a file that couldn't load. Any other output counts by exit code alone.
export const readTestRun = ({
  exitCode,
  stdout,
}: {
  exitCode: number;
  stdout: string;
}): TestRun => {
  if (exitCode === 0) {
    return TEST_RUN.passed;
  }
  const report = parseReport(stdout);
  if (report === null) {
    return TEST_RUN.failed;
  }
  const failedAssertion = report.testResults.some(({ assertionResults = [] }) =>
    assertionResults.some(({ status }) => status === 'failed'),
  );
  return failedAssertion ? TEST_RUN.failed : TEST_RUN.unloadable;
};
