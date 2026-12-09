import { readTestRun, TEST_RUN } from './read-test-run.ts';

const report = (testResults: readonly object[]) => JSON.stringify({ testResults });
const assertion = (status: string) => ({ status, assertionResults: [{ status }] });

describe('readTestRun', () => {
  it('passes when the command exits 0', () => {
    expect(readTestRun({ exitCode: 0, stdout: report([assertion('passed')]) })).toBe(
      TEST_RUN.passed,
    );
  });

  it('fails on an assertion failure in a Vitest or Jest report', () => {
    const stdout = report([assertion('passed'), assertion('failed')]);

    expect(readTestRun({ exitCode: 1, stdout })).toBe(TEST_RUN.failed);
  });

  it('reads the report past the text a runner prints around it', () => {
    const stdout = `RUN v3\n${report([assertion('failed')])}\n`;

    expect(readTestRun({ exitCode: 1, stdout })).toBe(TEST_RUN.failed);
  });

  it("can't load when a file fails without a test, as on a missing import or a syntax error", () => {
    const stdout = report([
      { status: 'failed', message: 'Cannot find module', assertionResults: [] },
    ]);

    expect(readTestRun({ exitCode: 1, stdout })).toBe(TEST_RUN.unloadable);
  });

  it("can't load when the file collected no tests", () => {
    expect(readTestRun({ exitCode: 1, stdout: report([]) })).toBe(TEST_RUN.unloadable);
  });

  it('falls back to the exit code for output it does not know', () => {
    expect(readTestRun({ exitCode: 1, stdout: 'not ok 1 - adds' })).toBe(TEST_RUN.failed);
    expect(readTestRun({ exitCode: 1, stdout: '{"other": 1}' })).toBe(TEST_RUN.failed);
  });
});
