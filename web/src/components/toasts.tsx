import { XIcon } from 'lucide-react';
import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import type { Toast } from '@/hooks/use-toasts';
import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

const SUCCESS_MS = 5000;

const ToastItem = ({
  toast,
  onDismiss,
  phone,
}: {
  readonly toast: Toast;
  readonly onDismiss: (id: number) => void;
  readonly phone: boolean;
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
          className={cn('-my-1', phone && TAP)}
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
        className={cn('-mt-1 -mr-1', phone && TAP)}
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
  phone = false,
}: {
  readonly toasts: readonly Toast[];
  readonly onDismiss: (id: number) => void;
  // Above the phone's tab bar, with buttons big enough for a thumb.
  readonly phone?: boolean;
}) => (
  <ul
    aria-label="Notifications"
    className={cn(
      'fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 md:bottom-14',
      phone && 'bottom-20 md:bottom-20',
    )}
  >
    {toasts.map((toast) => (
      <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} phone={phone} />
    ))}
  </ul>
);
