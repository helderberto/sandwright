import { useCallback, useRef, useState } from 'react';

import type { ToastInput } from '@/lib/run-actions';

export interface Toast extends ToastInput {
  readonly id: number;
}

export interface Toaster {
  readonly toasts: readonly Toast[];
  readonly show: (inputs: readonly ToastInput[]) => void;
  readonly dismiss: (id: number) => void;
}

export const useToasts = (): Toaster => {
  const [toasts, setToasts] = useState<readonly Toast[]>([]);
  const nextIdRef = useRef(0);

  const show = useCallback((inputs: readonly ToastInput[]) => {
    const added = inputs.map((input, index) => ({ ...input, id: nextIdRef.current + index }));
    nextIdRef.current += inputs.length;
    setToasts((current) => [...current, ...added]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  return { toasts, show, dismiss };
};
