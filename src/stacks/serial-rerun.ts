import type { Stack } from '#/shared';

// A test file inside the repo: relative, with no .. step, and not an option.
const insideRepo = (file: string) =>
  !file.startsWith('/') &&
  !file.startsWith('-') &&
  !/^[a-z]:/i.test(file) &&
  !file.split(/[\\/]/).includes('..');

const quote = (file: string) => `'${file.replaceAll("'", String.raw`'\''`)}'`;

// The command that reruns, one at a time, the test files a failed check names in its output.
// Null when no stack knows how, the project lacks the stack's runner, or the output names no
// file inside the repo. The output comes from the agent's code, so a file name is never trusted.
export const serialRerun = async ({
  stacks,
  output,
  dependencies,
}: {
  stacks: readonly Stack[];
  output: string;
  // The packages the project depends on, which tell whether a stack's runner is there.
  // Read only once a file is named.
  dependencies: () => Promise<readonly string[]>;
}): Promise<string | null> => {
  for (const { rerun } of stacks) {
    if (rerun !== undefined) {
      const files = new Set(
        [...output.matchAll(new RegExp(rerun.failedFile, 'gm'))].flatMap(([, file]) =>
          file === undefined || !insideRepo(file) ? [] : [file],
        ),
      );
      if (
        files.size > 0 &&
        (rerun.dependency === undefined || (await dependencies()).includes(rerun.dependency))
      ) {
        return rerun.command.replace('{files}', () => [...files].map(quote).join(' '));
      }
    }
  }
  return null;
};
