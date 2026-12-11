import { PinIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

interface PinButtonProps {
  readonly label: string;
  readonly pinned: boolean;
  readonly onClick: () => void;
}

// Shown on hover or focus, and always while pinned.
export const PinButton = ({ label, pinned, onClick }: PinButtonProps) => (
  <button
    type="button"
    aria-label={`Pin ${label}`}
    aria-pressed={pinned}
    title={pinned ? 'Unpin' : 'Pin to the top'}
    className={cn(
      'absolute right-2 bottom-2 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100',
      pinned ? 'text-foreground' : 'opacity-0',
    )}
    onClick={onClick}
  >
    <PinIcon className={cn('size-3.5', pinned ? 'fill-current' : '')} aria-hidden="true" />
  </button>
);
