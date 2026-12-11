import type { Connection } from '@/hooks/use-runs';
import { cn } from '@/lib/utils';

const LABELS: Readonly<Record<Connection, { readonly label: string; readonly dot: string }>> = {
  connecting: { label: 'Connecting', dot: 'bg-shell-muted animate-pulse' },
  live: { label: 'Live', dot: 'bg-[#95b987]' },
  reconnecting: { label: 'Reconnecting', dot: 'bg-[#dcab5e] animate-pulse' },
  offline: { label: 'Offline', dot: 'bg-[#f28b7f]' },
  unauthorized: { label: 'Locked', dot: 'bg-[#dcab5e]' },
};

export const ConnectionIndicator = ({ connection }: { readonly connection: Connection }) => {
  const { label, dot } = LABELS[connection];
  // The slot holds the widest label's room, so a new label never shifts the header.
  return (
    <div className="flex justify-start sm:w-connection">
      <div
        role="status"
        aria-live="polite"
        className="inline-flex h-7 rounded-full border px-2.5 items-center gap-2 border-shell-border text-xs font-medium text-shell-foreground"
      >
        <span
          className={cn('size-2 rounded-full transition-colors duration-300', dot)}
          aria-hidden="true"
        />
        <span className="sr-only sm:not-sr-only">{label}</span>
      </div>
    </div>
  );
};
