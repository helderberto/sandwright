import { useRef, useState } from 'react';

import type { ToastInput } from '@/lib/run-actions';

import type { QuickActs, QuickRequest } from './use-quick-acts';

// As long as the toast that offers Undo stays.
export const HOLD_MS = 5000;

export interface HeldActs {
  readonly hold: (request: QuickRequest, text: string) => void;
  // The runs whose action waits to be sent.
  readonly held: ReadonlySet<string>;
}

// Sends an action only after 5 seconds, so Undo cancels it. A device can't undo once it is sent.
export const useHeldActs = ({
  quick,
  show,
}: {
  readonly quick: QuickActs | null;
  readonly show: (toasts: readonly ToastInput[]) => void;
}): HeldActs => {
  const [held, setHeld] = useState<ReadonlySet<string>>(() => new Set());
  const timersRef = useRef(new Map<string, number>());
  const release = (id: string) => {
    timersRef.current.delete(id);
    setHeld((current) => new Set([...current].filter((each) => each !== id)));
  };
  const hold = (request: QuickRequest, text: string) => {
    if (quick === null || timersRef.current.has(request.id)) {
      return;
    }
    setHeld((current) => new Set([...current, request.id]));
    const timer = window.setTimeout(() => {
      release(request.id);
      void quick.act(request);
    }, HOLD_MS);
    timersRef.current.set(request.id, timer);
    show([
      {
        kind: 'success',
        text,
        lasts: HOLD_MS,
        undo: () => {
          window.clearTimeout(timer);
          release(request.id);
        },
      },
    ]);
  };
  return { hold, held };
};
