import { isHeld } from '#/shared';

import type { RunRecord } from './types.ts';

const NOT_MERGED = 'Not merged: ';

// Why a held or left-open run needs a person, in a few words for its row.
export const attentionLabel = (
  run: Pick<RunRecord, 'status' | 'error' | 'prUrl'>,
): string | null => {
  const error = run.error ?? '';
  if (isHeld(run)) {
    if (error.includes('.github/')) {
      return 'held: .github change';
    }
    if (error.includes('looks like a secret')) {
      return 'held: looks like a secret';
    }
    return /guarded path|defines the checks|which a check runs/.test(error)
      ? 'held: guarded change'
      : 'held: not published';
  }
  if (run.prUrl !== null && error.startsWith(NOT_MERGED)) {
    return /conflict/.test(error) ? 'PR open: conflicts' : 'PR open: not merged';
  }
  return null;
};
