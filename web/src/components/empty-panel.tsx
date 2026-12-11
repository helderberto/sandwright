import type { ReactNode } from 'react';

import mark from '@/assets/mark.svg';
import markDark from '@/assets/mark-dark.svg';

interface EmptyPanelProps {
  readonly heading: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}

// Every empty state: the brand mark, a heading, one line and an optional action.
export const EmptyPanel = ({ heading, action, children }: EmptyPanelProps) => (
  <div className="flex flex-col items-center rounded-xl border border-dashed bg-surface/60 px-6 py-14 text-center animate-in fade-in-0 duration-500">
    <img src={mark} alt="" className="size-14 dark:hidden" width={56} height={56} />
    <img src={markDark} alt="" className="hidden size-14 dark:block" width={56} height={56} />
    <h2 className="mt-5 text-base font-semibold">{heading}</h2>
    <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">{children}</p>
    {action === undefined ? null : (
      <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>
    )}
  </div>
);
