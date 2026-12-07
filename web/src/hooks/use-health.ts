import { useEffect, useState } from 'react';

import { fetchHealth } from '@/lib/api';
import type { HealthPayload } from '@/lib/types';

const CHECK_MS = 60_000;

// The server's running and installed versions, asked again every minute.
export const useHealth = (): HealthPayload | null => {
  const [health, setHealth] = useState<HealthPayload | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      fetchHealth(controller.signal).then(setHealth, () => undefined);
    };
    load();
    const timer = window.setInterval(load, CHECK_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return health;
};
