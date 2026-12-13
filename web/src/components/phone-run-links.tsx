import { ExternalLinkIcon } from 'lucide-react';

import { diffUrl } from '#/shared';

import { githubRef } from '@/lib/github-ref';
import { TAP } from '@/lib/phone';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

interface Link {
  readonly label: string;
  readonly href: string;
}

const linksOf = (run: RunRecord): readonly Link[] => {
  const changes = diffUrl(run);
  const { supersededBy } = run.triage;
  // A closed issue is already linked as the issue.
  const replaced = supersededBy?.runId === null ? null : (supersededBy?.url ?? null);
  return [
    ...(run.issue === null || run.issueUrl === null
      ? []
      : [{ label: `Issue #${run.issue.number}`, href: run.issueUrl }]),
    ...(run.prUrl === null ? [] : [{ label: githubRef(run.prUrl), href: run.prUrl }]),
    ...(changes === null ? [] : [{ label: 'Changes', href: changes }]),
    ...(replaced === null ? [] : [{ label: `Replaced by ${githubRef(replaced)}`, href: replaced }]),
  ];
};

interface PhoneRunLinksProps {
  readonly run: RunRecord;
}

// Where to read more on GitHub, each a chip a thumb can hit.
export const PhoneRunLinks = ({ run }: PhoneRunLinksProps) => {
  const links = linksOf(run);
  if (links.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Links" className="flex flex-wrap gap-2">
      {links.map(({ label, href }) => (
        <li key={label}>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className={cn(
              TAP,
              'inline-flex items-center gap-1.5 rounded-full border px-3 text-sm text-primary active:bg-accent',
            )}
          >
            {label}
            <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
};
