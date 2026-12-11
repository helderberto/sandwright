import { createContext, use } from 'react';

// The keys of the writes in flight on the page, so any button can show it.
export const PendingContext = createContext<ReadonlySet<string>>(new Set());

export const usePending = (keys: readonly string[]): boolean => {
  const pending = use(PendingContext);
  return keys.some((key) => pending.has(key));
};
