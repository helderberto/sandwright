import { ArrowLeftIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { followLink } from '@/hooks/use-page';
import type { StoredReport } from '#/report';
import { COST_LABEL, formatCost } from '#/shared';

import { EmptyPanel } from './empty-panel';

interface Item {
  readonly key: string;
  readonly content: ReactNode;
}

const Section = ({ name, items }: { readonly name: string; readonly items: readonly Item[] }) =>
  items.length === 0 ? null : (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-semibold">{name}</h3>
      <ul className="flex flex-col gap-1 text-sm">
        {items.map(({ key, content }) => (
          <li key={key}>{content}</li>
        ))}
      </ul>
    </section>
  );

const texts = (lines: readonly string[]): readonly Item[] =>
  lines.map((line) => ({ key: line, content: line }));

const Link = ({ href, children }: { readonly href: string; readonly children: string }) => (
  <a href={href} className="underline underline-offset-2" target="_blank" rel="noreferrer">
    {children}
  </a>
);

const firstTryText = ({ merged, firstTry }: StoredReport['report']['firstTry']): string =>
  merged === 0
    ? 'First try: no merges'
    : `First try: ${Math.round((firstTry / merged) * 100)}% (${firstTry} of ${merged})`;

const ReportBody = ({ report }: { readonly report: StoredReport['report'] }) => (
  <div className="flex flex-col gap-4">
    {report.needsYou.length === 0 ? (
      <p className="text-sm">Nothing needs you</p>
    ) : (
      <Section name="Needs you" items={texts(report.needsYou)} />
    )}
    <Section
      name="Merged"
      items={report.merged.map(({ title, url }) => ({
        key: `${title} ${url ?? ''}`,
        content: url === null ? title : <Link href={url}>{title}</Link>,
      }))}
    />
    <Section
      name="Reverted"
      items={report.reverted.map(({ title, url, reason }) => ({
        key: url,
        content: (
          <>
            {`${title}: ${reason} `}
            <Link href={url}>Revert pull request</Link>
          </>
        ),
      }))}
    />
    <Section name="Flaky tests" items={texts(report.flaky)} />
    <p className="text-sm text-muted-foreground">
      {report.costUsd === null
        ? 'Cost: unknown'
        : `Cost: ${formatCost(report.costUsd)}, ${COST_LABEL}`}
      {' · '}
      {firstTryText(report.firstTry)}
    </p>
  </div>
);

const day = (at: string): string =>
  new Date(at).toLocaleDateString(undefined, { dateStyle: 'full' });

// The latest morning report, and the days before. Read-only, so a phone can open it from anywhere.
export const ReportView = ({ reports }: { readonly reports: readonly StoredReport[] }) => {
  const [latest, ...earlier] = reports;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16">
      <a
        href="/"
        onClick={followLink}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to runs
      </a>
      <h1 className="text-xl font-semibold tracking-tight">Morning report</h1>
      {latest === undefined ? (
        <EmptyPanel heading="No report yet">
          Set report.at in the machine file and keep sandwright watch running.
        </EmptyPanel>
      ) : (
        <article className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">{day(latest.at)}</h2>
          <ReportBody report={latest.report} />
        </article>
      )}
      {earlier.length === 0 ? null : (
        <section className="flex flex-col gap-6">
          <h2 className="text-base font-semibold">Earlier reports</h2>
          {earlier.map(({ at, report }) => (
            <article key={at} className="flex flex-col gap-3">
              <h3 className="text-base font-semibold">{day(at)}</h3>
              <ReportBody report={report} />
            </article>
          ))}
        </section>
      )}
    </main>
  );
};
