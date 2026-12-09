import type { Earlier } from '#/shared';

const UNKNOWN: Omit<Earlier, 'note'> = { ended: null, failedCheck: null, error: null };

// What the first pass carries on from: the note on the branch, which is the latest, or else the
// one the record kept, such as for a retry on a fresh branch.
export const carriedEarlier = ({
  earlier,
  note,
}: {
  earlier: Earlier | undefined;
  note: string;
}): Earlier | undefined => {
  if (note.trim() === '') {
    return earlier;
  }
  return { ...(earlier ?? UNKNOWN), note };
};
