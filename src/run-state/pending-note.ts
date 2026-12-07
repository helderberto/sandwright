import type { RunNote, RunRecord } from '#/shared';

// The note a continue left on the record that no pass has had yet.
export const pendingNote = (record: RunRecord | null): RunNote | undefined => {
  const note = record?.note ?? null;
  if (note === null || record?.passes.some(({ startedAt }) => startedAt >= note.addedAt)) {
    return undefined;
  }
  return note;
};
