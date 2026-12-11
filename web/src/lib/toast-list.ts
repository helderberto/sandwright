import type { ToastInput } from './run-actions';

export const MAX_TOASTS = 3;

export interface Toast extends ToastInput {
  readonly id: number;
}

const same = (a: ToastInput, b: ToastInput) => a.kind === b.kind && a.text === b.text;

// An identical toast is replaced, never stacked. A toast being replaced keeps its place.
export const addToasts = ({
  current,
  added,
  replacing = null,
}: {
  readonly current: readonly Toast[];
  readonly added: readonly Toast[];
  readonly replacing?: number | null;
}): readonly Toast[] => {
  const fresh = added.filter(
    (toast, index) => added.findIndex((each) => same(each, toast)) === index,
  );
  const kept = current.filter(
    (toast) => toast.id === replacing || !fresh.some((each) => same(each, toast)),
  );
  const placed = kept.some((toast) => toast.id === replacing)
    ? kept.flatMap((toast) => (toast.id === replacing ? fresh : [toast]))
    : [...kept, ...fresh];
  return placed.slice(-MAX_TOASTS);
};
