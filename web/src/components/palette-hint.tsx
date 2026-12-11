import { SearchIcon } from 'lucide-react';

import { OPEN_PALETTE_EVENT } from '@/hooks/use-command-palette';
import { usePage } from '@/hooks/use-page';

const modifier = (): string => (/mac|iphone|ipad/i.test(navigator.userAgent) ? '⌘' : 'Ctrl');

// The top bar's key hint. Only the runs page has a palette; a touch screen has no keys.
export const PaletteHint = () => {
  if (usePage() !== 'runs') {
    return null;
  }
  return (
    <button
      type="button"
      aria-label="Open the command palette"
      aria-keyshortcuts="Meta+K Control+K"
      onClick={() => {
        window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
      }}
      className="hidden h-9 items-center gap-2 rounded-md border border-shell-border px-2.5 text-sm text-shell-muted transition-colors hover:text-shell-foreground focus-visible:outline-2 focus-visible:outline-shell-foreground md:inline-flex pointer-coarse:hidden"
    >
      <SearchIcon className="size-4" aria-hidden="true" />
      <kbd className="font-mono text-xs whitespace-nowrap">{modifier()} K</kbd>
    </button>
  );
};
