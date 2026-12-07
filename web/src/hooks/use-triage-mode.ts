import { useState } from 'react';

import type { RunRecord } from '@/lib/types';

export interface TriageMode {
  // The runs triage steps through, fixed when it opened. Null while closed.
  readonly ids: readonly string[] | null;
  readonly open: () => void;
  readonly close: () => void;
}

export const useTriageMode = (attention: () => readonly RunRecord[]): TriageMode => {
  const [ids, setIds] = useState<readonly string[] | null>(null);
  return {
    ids,
    open: () => {
      setIds(attention().map((run) => run.id));
    },
    close: () => {
      setIds(null);
    },
  };
};
