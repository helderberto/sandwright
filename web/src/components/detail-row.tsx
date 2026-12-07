import type { ReactNode } from 'react';

import { CopyButton } from './copy-button';

export const Row = ({
  term,
  children,
}: {
  readonly term: string;
  readonly children: ReactNode;
}) => (
  <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 py-1.5">
    <dt className="text-xs text-muted-foreground">{term}</dt>
    <dd className="min-w-0 text-sm">{children}</dd>
  </div>
);

export const Path = ({ value, copy }: { readonly value: string; readonly copy: string }) => (
  <span className="flex min-w-0 items-center gap-1">
    <span className="font-mono text-[0.8125rem] break-all">{value}</span>
    <CopyButton value={value} label={copy} className="-my-1 size-6 shrink-0" />
  </span>
);
