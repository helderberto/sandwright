import type { ReactNode } from 'react';

import markDark from '@/assets/mark-dark.svg';

import { MachineBadge } from './machine-badge';

interface HeaderFrameProps {
  readonly children: ReactNode;
}

// The bar and brand, drawn at once and in place; the controls fill in when their chunk lands.
export const HeaderFrame = ({ children }: HeaderFrameProps) => (
  <header className="sticky top-0 z-40 bg-shell text-shell-foreground">
    <div className="mx-auto flex h-14 max-w-page items-center gap-3 px-4 sm:px-6">
      <a
        href="/"
        className="flex items-center gap-2.5 rounded-md focus-visible:outline-shell-foreground"
        aria-label="sandwright dashboard"
      >
        <img src={markDark} alt="" className="size-8" width={32} height={32} />
        <span className="max-[24rem]:hidden text-[0.9375rem] font-extrabold tracking-[-0.02em] uppercase">
          sandwright
        </span>
      </a>
      <span className="hidden text-sm text-shell-muted lg:inline">Runs</span>
      {children}
    </div>
  </header>
);

const CONTROLS = 'ml-auto flex items-center gap-1.5';

interface HeaderControlsProps {
  readonly children: ReactNode;
}

export const HeaderControls = ({ children }: HeaderControlsProps) => (
  <div className={CONTROLS}>{children}</div>
);

// Same sizes as the real controls: the connection pill and three icon buttons.
export const HeaderShell = () => (
  <HeaderFrame>
    <div className={CONTROLS} data-skeleton="controls" aria-hidden="true">
      <MachineBadge name={undefined} />
      <span
        data-skeleton="pill"
        className="h-7 w-connection-dot sm:w-connection rounded-full bg-shell-border/60"
      />
      {[0, 1, 2].map((key) => (
        <span key={key} className="size-9 rounded-md bg-shell-border/40" />
      ))}
    </div>
  </HeaderFrame>
);
