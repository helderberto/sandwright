import { mainChangeLines } from './main-change-prompt.ts';
import { overlapLines } from './overlap-prompt.ts';
import type { ChecksRun } from './types.ts';

// Notes from sandwright for a run's next pass, read once per pass: runs that change the same
// files, and what merged into main. Add a kind of note here.
export const promptNotes = async ({
  overlaps,
  mainChanges,
}: Pick<ChecksRun, 'overlaps' | 'mainChanges'>): Promise<readonly string[]> => [
  ...overlapLines((await overlaps?.()) ?? []),
  ...mainChangeLines((await mainChanges?.()) ?? []),
];
