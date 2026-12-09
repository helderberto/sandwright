import { FLAKY_HOW, type FlakyTest } from '#/shared';
import type { CheckFailure } from './checks-prompt.ts';
import { filesOnBase, quote, type Run, type Shell } from './tests-on-base.ts';

// More failing files than this is a broken branch, not a flaky test.
const MAX_FILES = 5;

const logged =
  ({ exec, log }: { exec: Shell; log: (text: string) => Promise<void> }): Shell =>
  async (command) => {
    await log(`\nsandwright: flaky: ${command}\n`);
    const result = await exec(command);
    await log(`${result.stdout}${result.stderr}\nsandwright: exit ${result.exitCode}\n`);
    return result;
  };

const words = (command: string) => command.replace(/\s+run\b/, '').trim();

// Only the check that runs the tests can be flaky: a typecheck error in a test file is the branch's.
const runsTests = ({ command, testCommand }: { command: string; testCommand: string }) => {
  const runner = words(testCommand.replace('{files}', '').replace(/\s--\s*$/, ''));
  return words(command).startsWith(runner);
};

const split = (stdout: string) => stdout.split('\0').filter((file) => file !== '');

const failingFiles = async ({ exec, run, output }: { exec: Shell; run: Run; output: string }) => {
  const globs = run.failFirst.testFiles.map((glob) => quote(`:(glob)${glob}`));
  const { stdout } = await exec(`git ls-files -z -- ${globs.join(' ')}`);
  return split(stdout).filter((file) => output.includes(file));
};

const changedFiles = async ({ exec, run }: { exec: Shell; run: Run }) => {
  const { stdout } = await exec(
    `git diff --name-only --no-renames --diff-filter=AM -z ${run.base} HEAD`,
  );
  return split(stdout);
};

const forgiven = async ({
  exec,
  run,
  file,
}: {
  exec: Shell;
  run: Run;
  file: string;
}): Promise<FlakyTest | null> => {
  const command = run.failFirst.testCommand.replaceAll('{files}', quote(file));
  if ((await exec(command)).exitCode === 0) {
    return { file, how: FLAKY_HOW.passedAlone };
  }
  const [onBase] = await filesOnBase({ exec, run, files: [file] });
  return onBase?.failed === true || onBase?.unloadable === true
    ? { file, how: FLAKY_HOW.failedOnBase }
    : null;
};

// Reruns the test files a check failed on, each alone. Null unless every one of them is flaky:
// it passes alone or fails on the base commit too, and the branch never added or changed it.
export const flakyTests = async ({
  run,
  failure,
  ...shell
}: {
  exec: Shell;
  log: (text: string) => Promise<void>;
  run: Run;
  failure: CheckFailure;
}): Promise<readonly FlakyTest[] | null> => {
  if (!runsTests({ command: failure.command, testCommand: run.failFirst.testCommand })) {
    return null;
  }
  const exec = logged(shell);
  const files = await failingFiles({ exec, run, output: failure.output });
  if (files.length === 0 || files.length > MAX_FILES) {
    return null;
  }
  const changed = await changedFiles({ exec, run });
  if (files.some((file) => changed.includes(file))) {
    return null;
  }
  return files.reduce<Promise<readonly FlakyTest[] | null>>(async (previous, file) => {
    const done = await previous;
    const test = done === null ? null : await forgiven({ exec, run, file });
    return done === null || test === null ? null : [...done, test];
  }, Promise.resolve([]));
};
