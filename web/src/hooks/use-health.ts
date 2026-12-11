import { useEffect, useState } from 'react';

import { fetchHealth } from '@/lib/api';
import type { HealthPayload } from '@/lib/types';

const CHECK_MS = 60_000;

// The server's running and installed versions, asked again every minute and on return to the page.
export const useHealth = (): HealthPayload | null => {
  const [health, setHealth] = useState<HealthPayload | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      fetchHealth(controller.signal).then(setHealth, () => undefined);
    };
    const onShow = () => {
      if (document.visibilityState === 'visible') {
        load();
      }
    };
    load();
    const timer = window.setInterval(load, CHECK_MS);
    document.addEventListener('visibilitychange', onShow);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, []);

  return health;
};
