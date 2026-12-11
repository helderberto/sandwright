import { useEffect, useState } from 'react';

import { fetchPulls } from '@/lib/api';
import type { PullStates } from '@/lib/open-branches';

const REFRESH_MS = 120_000;

// Each pull request's state on GitHub. Asked on load and every two minutes: no event announces a merge.
export const usePullStates = (): PullStates => {
  const [pulls, setPulls] = useState<PullStates>({});

  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      fetchPulls(controller.signal).then(setPulls, () => undefined);
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  return pulls;
};
