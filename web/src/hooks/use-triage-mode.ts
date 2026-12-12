import { useState } from 'react';

import type { RunRecord } from '@/lib/types';

import { useTriageLink } from './use-notification-actions';

export interface TriageMode {
  // The runs triage steps through, fixed when it opened. Null while closed.
  readonly ids: readonly string[] | null;
  readonly open: () => void;
  readonly close: () => void;
}

export const useTriageMode = (attention: () => readonly RunRecord[]): TriageMode => {
  const [ids, setIds] = useState<readonly string[] | null>(null);
  const open = () => {
    setIds(attention().map((run) => run.id));
  };
  useTriageLink(open);
  return {
    ids,
    open,
    close: () => {
      setIds(null);
    },
  };
};
