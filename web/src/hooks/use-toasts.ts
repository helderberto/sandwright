import { useCallback, useRef, useState } from 'react';

import type { ToastInput } from '@/lib/run-actions';
import { addToasts, type Toast } from '@/lib/toast-list';

export type { Toast } from '@/lib/toast-list';

// A slow action shows "loading" only after this long, so a quick one never flashes.
export const LOADING_DELAY_MS = 400;

// Shows the outcome of an action in place of its loading toast.
export type Settle = (inputs: readonly ToastInput[]) => void;

export interface Toaster {
  readonly toasts: readonly Toast[];
  readonly show: (inputs: readonly ToastInput[]) => void;
  readonly dismiss: (id: number) => void;
  readonly loading: (text: string) => Settle;
}

export const useToasts = (): Toaster => {
  const [toasts, setToasts] = useState<readonly Toast[]>([]);
  const nextIdRef = useRef(0);

  const withIds = useCallback((inputs: readonly ToastInput[]) => {
    const added = inputs.map((input, index) => ({ ...input, id: nextIdRef.current + index }));
    nextIdRef.current += inputs.length;
    return added;
  }, []);

  const show = useCallback(
    (inputs: readonly ToastInput[]) => {
      const added = withIds(inputs);
      setToasts((current) => addToasts({ current, added }));
    },
    [withIds],
  );

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const loading = useCallback(
    (text: string): Settle => {
      const pending = withIds([{ kind: 'loading', text }]);
      const timer = window.setTimeout(() => {
        setToasts((current) => addToasts({ current, added: pending }));
      }, LOADING_DELAY_MS);
      return (inputs) => {
        window.clearTimeout(timer);
        const added = withIds(inputs);
        setToasts((current) => addToasts({ current, added, replacing: pending[0]?.id ?? null }));
      };
    },
    [withIds],
  );

  return { toasts, show, dismiss, loading };
};
