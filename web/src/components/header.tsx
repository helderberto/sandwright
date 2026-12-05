import markDark from '@/assets/mark-dark.svg';
import type { Connection } from '@/hooks/use-runs';

import { ConnectionIndicator } from './connection-indicator';
import { ThemeToggle } from './theme-toggle';

export const Header = ({ connection }: { readonly connection: Connection }) => (
  <header className="sticky top-0 z-40 bg-shell text-shell-foreground">
    <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
      <a
        href="/"
        className="flex items-center gap-2.5 rounded-md focus-visible:outline-shell-foreground"
        aria-label="sandwright dashboard"
      >
        <img src={markDark} alt="" className="size-8" width={32} height={32} />
        <span className="text-[0.9375rem] font-extrabold tracking-[-0.02em] uppercase">
          sandwright
        </span>
      </a>
      <span className="hidden text-sm text-shell-muted sm:inline">Runs</span>
      <div className="ml-auto flex items-center gap-1.5">
        <ConnectionIndicator connection={connection} />
        <ThemeToggle />
      </div>
    </div>
  </header>
);
