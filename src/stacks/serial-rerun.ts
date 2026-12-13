import type { Stack } from '#/shared';

// The command that reruns, one at a time, the test files a failed check names in its output.
// Null when no stack knows how, or the output names no file.
export const serialRerun = ({
  stacks,
  output,
}: {
  stacks: readonly Stack[];
  output: string;
}): string | null => {
  for (const { rerun } of stacks) {
    if (rerun !== undefined) {
      const files = new Set(
        [...output.matchAll(new RegExp(rerun.failedFile, 'gm'))].flatMap(([, file]) =>
          file === undefined ? [] : [file],
        ),
      );
      if (files.size > 0) {
        return rerun.command.replace('{files}', [...files].join(' '));
      }
    }
  }
  return null;
};
