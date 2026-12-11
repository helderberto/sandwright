import { useCallback, useRef, useState } from 'react';

import type { Activity, ActivitySpec } from '@/lib/activity';

import type { Toaster } from './use-toasts';

export interface Activities extends Activity {
  // The keys of the work in flight.
  readonly pending: ReadonlySet<string>;
}

// Runs the page's writes one at a time per key, with a loading toast when one is slow.
export const useActivity = (loading: Toaster['loading']): Activities => {
  const inflightRef = useRef<ReadonlySet<string>>(new Set());
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());

  const hold = useCallback((keys: readonly string[], on: boolean) => {
    inflightRef.current = on
      ? new Set([...inflightRef.current, ...keys])
      : new Set([...inflightRef.current].filter((key) => !keys.includes(key)));
    setPending(inflightRef.current);
  }, []);

  const run = useCallback(
    async <R>({ keys, text, task, toasts }: ActivitySpec<R>): Promise<R | null> => {
      if (keys.some((key) => inflightRef.current.has(key))) {
        return null;
      }
      hold(keys, true);
      const settle = loading(text);
      try {
        const result = await task();
        settle(toasts(result));
        return result;
      } catch (error) {
        settle([]);
        throw error;
      } finally {
        hold(keys, false);
      }
    },
    [hold, loading],
  );

  return { run, pending };
};
