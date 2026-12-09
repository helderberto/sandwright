import type { MainCheck } from '#/shared';

// What follows a merge: the hook that tells the runs still working, then the check of main.
// A failing hook never undoes the merge.
export const afterMerge = async <J>({
  merged,
  landing,
  run,
}: {
  merged: string;
  landing: {
    readonly merged?: (input: { job: J; pr: string }) => Promise<void>;
    readonly mainCheck?: (input: { job: J; pr: string; wasGreen: boolean }) => Promise<MainCheck>;
  };
  run: { job: J; pr: string; wasGreen: boolean };
}): Promise<MainCheck | undefined> => {
  if (merged !== 'merged') {
    return undefined;
  }
  try {
    await landing.merged?.({ job: run.job, pr: run.pr });
  } catch {
    // The runs still working only miss a note.
  }
  return landing.mainCheck?.(run);
};
