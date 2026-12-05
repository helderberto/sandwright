import type { ReactNode } from 'react';

export const Kbd = ({ children }: { readonly children: ReactNode }) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-b-2 bg-surface px-1.5 font-mono text-[0.6875rem] leading-none font-medium text-foreground">
    {children}
  </kbd>
);
