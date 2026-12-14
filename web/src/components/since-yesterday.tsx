import type { ReactNode } from 'react';

import { COST_LABEL, formatCost } from '#/shared';
import { type FlakySighting, sinceYesterday } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { SECTION_LABEL } from './section-label';

interface LinkProps {
  readonly href: string;
  readonly children: string;
}

const Link = ({ href, children }: LinkProps) => (
  <a href={href} className="underline underline-offset-2" target="_blank" rel="noreferrer">
    {children}
  </a>
);

interface ItemsProps {
  readonly name: string;
  readonly items: readonly { readonly key: string; readonly content: ReactNode }[];
}

const Items = ({ name, items }: ItemsProps) =>
  items.length === 0 ? null : (
    <section aria-label={name} className="flex flex-col gap-1">
      <h3 className="text-sm font-semibold">
        {name}
        <span className="ml-1.5 text-muted-foreground tabular-nums">{items.length}</span>
      </h3>
      <ul className="flex flex-col gap-1 text-sm break-words">
        {items.map(({ key, content }) => (
          <li key={key}>{content}</li>
        ))}
      </ul>
    </section>
  );

interface SinceYesterdayProps {
  readonly runs: readonly RunRecord[];
  readonly sightings: readonly FlakySighting[];
  readonly now: number;
}

// The last 24 hours, read from the runs the page already has: no schedule and no watch needed.
export const SinceYesterday = ({ runs, sightings, now }: SinceYesterdayProps) => {
  const { merged, reverted, flaky, costUsd } = sinceYesterday({ runs, sightings, now });
  const quiet = merged.length + reverted.length + flaky.length === 0;
  return (
    <section
      aria-label="Since yesterday"
      className="flex flex-col gap-3 rounded-xl border bg-surface p-4 sm:px-5"
    >
      <h2 className={SECTION_LABEL}>Since yesterday</h2>
      {quiet ? <p className="text-sm">Nothing merged, reverted or flaky.</p> : null}
      <Items
        name="Merged"
        items={merged.map(({ title, url }) => ({
          key: `${title} ${url ?? ''}`,
          content: url === null ? title : <Link href={url}>{title}</Link>,
        }))}
      />
      <Items
        name="Reverted"
        items={reverted.map(({ title, url, reason }) => ({
          key: url,
          content: (
            <>
              <Link href={url}>{title}</Link>
              {`: ${reason}`}
            </>
          ),
        }))}
      />
      <Items name="Flaky tests" items={flaky.map((file) => ({ key: file, content: file }))} />
      {costUsd === null ? null : (
        <p className="text-xs text-muted-foreground tabular-nums">
          {`Cost: ${formatCost(costUsd)}, ${COST_LABEL}`}
        </p>
      )}
    </section>
  );
};
