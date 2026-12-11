import type { ReactNode } from 'react';

interface KbdProps {
  readonly children: ReactNode;
}

export const Kbd = ({ children }: KbdProps) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-b-2 bg-surface px-1.5 font-mono text-xs leading-none font-medium text-foreground">
    {children}
  </kbd>
);
