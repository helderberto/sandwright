import { lazy, Suspense, useState } from 'react';

import type { Connection } from '@/hooks/use-runs';
import { cn } from '@/lib/utils';

// The panel and its dialog load on the first tap, so the header stays light.
const LazyServerPanel = lazy(() =>
  import('./server-panel').then((module) => ({ default: module.ServerPanel })),
);

const LABELS: Readonly<Record<Connection, { readonly label: string; readonly dot: string }>> = {
  connecting: { label: 'Connecting', dot: 'bg-shell-muted animate-pulse' },
  live: { label: 'Live', dot: 'bg-[#95b987]' },
  reconnecting: { label: 'Reconnecting', dot: 'bg-[#dcab5e] animate-pulse' },
  offline: { label: 'Offline', dot: 'bg-[#f28b7f]' },
  unauthorized: { label: 'Locked', dot: 'bg-[#dcab5e]' },
};

interface ConnectionIndicatorProps {
  readonly connection: Connection;
}

export const ConnectionIndicator = ({ connection }: ConnectionIndicatorProps) => {
  const { label, dot } = LABELS[connection];
  const [open, setOpen] = useState<boolean | null>(null);
  // The slot holds the widest label's room, so a new label never shifts the header.
  return (
    <div className="flex justify-start sm:w-connection">
      <button
        type="button"
        aria-label={`Server: ${label}`}
        aria-haspopup="dialog"
        aria-expanded={open === true}
        onClick={() => {
          setOpen(true);
        }}
        className="group inline-flex min-h-11 min-w-11 cursor-pointer items-center rounded-full focus-visible:outline-none"
      >
        <span className="inline-flex h-7 items-center gap-2 rounded-full border border-shell-border px-2.5 text-xs font-medium text-shell-foreground transition-colors group-hover:bg-shell-foreground/10 group-focus-visible:outline-2 group-focus-visible:outline-shell-foreground">
          <span
            className={cn('size-2 rounded-full transition-colors duration-300', dot)}
            aria-hidden="true"
          />
          <span role="status" aria-live="polite" className="sr-only sm:not-sr-only">
            {label}
          </span>
        </span>
      </button>
      {open === null ? null : (
        <Suspense fallback={null}>
          <LazyServerPanel connection={connection} open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </div>
  );
};
