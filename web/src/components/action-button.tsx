import { LoaderCircleIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { Button } from '@/components/ui/button';

import { usePending } from './pending-context';

const NO_KEYS: readonly string[] = [];

interface ActionButtonProps extends ComponentProps<typeof Button> {
  // The label while the action is in flight: "Continuing…".
  readonly pendingLabel: string;
  readonly icon?: ReactNode;
  readonly pending?: boolean;
  // The page's writes this button waits for: busy while any is in flight.
  readonly busyKeys?: readonly string[];
}

// A button for an action: while it's in flight it's disabled, busy, and spins, so a tap can't repeat.
export const ActionButton = ({
  pendingLabel,
  icon = null,
  pending = false,
  busyKeys = NO_KEYS,
  disabled = false,
  children,
  ...props
}: ActionButtonProps) => {
  const busy = usePending(busyKeys) || pending;
  return (
    <Button {...props} disabled={disabled || busy} aria-busy={busy || undefined}>
      {busy ? (
        <LoaderCircleIcon aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      ) : (
        icon
      )}
      {busy ? pendingLabel : children}
    </Button>
  );
};
