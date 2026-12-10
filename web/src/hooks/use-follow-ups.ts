import { useEffect, useState } from 'react';

import { fetchFollowUps } from '@/lib/api';
import type { ActOnRun } from '@/lib/run-actions';
import type { FollowUpItem } from '@/lib/types';

const REFRESH_MS = 60_000;

// The open follow-ups, and the move that reports one failed. Asked on load and each minute: they live on GitHub, so no event announces them.
export const useFollowUps = (onAct: ActOnRun | null = null) => {
  const [followUps, setFollowUps] = useState<readonly FollowUpItem[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      fetchFollowUps(controller.signal).then(setFollowUps, () => undefined);
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  const onFail =
    onAct === null
      ? null
      : async (runId: string, note: string) => {
          await onAct({ action: 'fail', id: runId, body: { note } });
        };
  return { followUps, onFail };
};
