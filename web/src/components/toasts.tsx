import { CircleAlertIcon, CircleCheckIcon, LoaderCircleIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import type { Toast } from '@/hooks/use-toasts';
import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

const SUCCESS_MS = 4000;
// A refusal longer than this folds to two lines.
const LONG_TEXT = 90;
// Long enough to read it and reach Undo.
const UNDO_MS = 10_000;

interface ToastItemProps {
  readonly toast: Toast;
  readonly onDismiss: (id: number) => void;
  readonly phone: boolean;
}

const ToastItem = ({ toast, onDismiss, phone }: ToastItemProps) => {
  const error = toast.kind === 'error';
  const loading = toast.kind === 'loading';
  const [expanded, setExpanded] = useState(false);
  const folds = error && toast.text.length > LONG_TEXT;
  // Pointer or focus on the toast holds it, so it never goes while being read or reached.
  const [held, setHeld] = useState({ pointer: false, focus: false });
  const holding = held.pointer || held.focus;
  const lasts = toast.lasts ?? (toast.undo === undefined ? SUCCESS_MS : UNDO_MS);

  useEffect(() => {
    if (error || loading || holding) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, lasts);
    return () => {
      window.clearTimeout(timer);
    };
  }, [error, loading, holding, lasts, onDismiss, toast.id]);
  const KindIcon = loading ? LoaderCircleIcon : error ? CircleAlertIcon : CircleCheckIcon;

  return (
    <li
      role={error ? 'alert' : 'status'}
      aria-busy={loading || undefined}
      onPointerEnter={() => {
        setHeld((was) => ({ ...was, pointer: true }));
      }}
      onPointerLeave={() => {
        setHeld((was) => ({ ...was, pointer: false }));
      }}
      onFocus={() => {
        setHeld((was) => ({ ...was, focus: true }));
      }}
      onBlur={() => {
        setHeld((was) => ({ ...was, focus: false }));
      }}
      className={cn(
        'pointer-events-auto flex items-start gap-2 rounded-lg border bg-surface p-3 text-sm shadow-lg duration-300 ease-out-expo animate-in fade-in-0 motion-reduce:animate-none',
        phone ? 'slide-in-from-top-2' : 'slide-in-from-bottom-2',
        error && 'border-status-failed/40 text-status-failed',
      )}
    >
      <KindIcon
        aria-hidden="true"
        className={cn(
          'mt-0.5 size-4 shrink-0',
          error ? 'text-status-failed' : 'text-status-done',
          loading && 'animate-spin text-muted-foreground motion-reduce:animate-none',
        )}
      />
      <p className={cn('min-w-0 flex-1 break-words', folds && !expanded && 'line-clamp-2')}>
        {toast.text}
      </p>
      {folds ? (
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={expanded}
          className={cn('-my-1', phone && TAP)}
          onClick={() => {
            setExpanded((was) => !was);
          }}
        >
          {expanded ? 'Show less' : 'Show more'}
        </Button>
      ) : null}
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

interface ToastsProps {
  readonly toasts: readonly Toast[];
  readonly onDismiss: (id: number) => void;
  // Above the phone's tab bar, with buttons big enough for a thumb.
  readonly phone?: boolean;
}

// What an action did, at most three. A result goes by itself; a refusal stays until dismissed.
// On a phone they sit at the top, so they never cover the tab bar or the buttons.
export const Toasts = ({ toasts, onDismiss, phone = false }: ToastsProps) => (
  <ul
    aria-label="Notifications"
    className={cn(
      'pointer-events-none fixed z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2',
      phone
        ? 'top-[calc(env(safe-area-inset-top)+0.5rem)] right-4'
        : 'right-4 bottom-4 md:bottom-14',
    )}
  >
    {toasts.map((toast) => (
      <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} phone={phone} />
    ))}
  </ul>
);
