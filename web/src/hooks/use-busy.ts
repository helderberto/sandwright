import { useCallback } from 'react';

import { useActivity } from './use-activity';

const NO_LOADING = () => () => undefined;

// Work one control starts: no toast, but the same key can't start twice while it runs.
export const useBusy = () => {
  const { run, pending } = useActivity(NO_LOADING);
  const track = useCallback(
    <R>(key: string, task: () => Promise<R>) =>
      run({ keys: [key], text: '', task, toasts: () => [] }),
    [run],
  );
  return { track, busy: (key: string) => pending.has(key) };
};
