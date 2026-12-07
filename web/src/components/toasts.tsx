import { XIcon } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import type { Toast } from '@/hooks/use-toasts';
import { cn } from '@/lib/utils';

const SUCCESS_MS = 5000;

const ToastItem = ({
  toast,
  onDismiss,
}: {
  readonly toast: Toast;
  readonly onDismiss: (id: number) => void;
}) => {
  const error = toast.kind === 'error';

  useEffect(() => {
    if (error) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, SUCCESS_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [error, onDismiss, toast.id]);

  return (
    <li
      role={error ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-lg border bg-surface p-3 text-sm shadow-md',
        error && 'border-status-failed/40 text-status-failed',
      )}
    >
      <p className="min-w-0 flex-1 break-words">{toast.text}</p>
      {toast.undo === undefined ? null : (
        <Button
          variant="outline"
          size="sm"
          className="-my-1"
          onClick={() => {
            toast.undo?.();
            onDismiss(toast.id);
          }}
        >
          Undo
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Dismiss"
        className="-mt-1 -mr-1"
        onClick={() => {
          onDismiss(toast.id);
        }}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </li>
  );
};

// What an action did. A result goes by itself; a refusal stays until dismissed.
export const Toasts = ({
  toasts,
  onDismiss,
}: {
  readonly toasts: readonly Toast[];
  readonly onDismiss: (id: number) => void;
}) => (
  <ul
    aria-label="Notifications"
    className="fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 md:bottom-14"
  >
    {toasts.map((toast) => (
      <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
    ))}
  </ul>
);
