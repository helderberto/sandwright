import { ExternalLinkIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { BRANCH_ORDER, type BranchState, type OpenBranch } from '@/lib/open-branches';

const SHOWN = 5;

interface StateLook {
  readonly label: string;
  // How the heading counts it: "3 need you".
  readonly counted: string;
  readonly tone: string;
}

const STATES: Readonly<Record<BranchState, StateLook>> = {
  replaced: { label: 'Replaced', counted: 'replaced', tone: 'text-status-stopped' },
  'pr-open': { label: 'PR open', counted: 'PR open', tone: 'text-status-done' },
  'pr-closed': { label: 'PR closed', counted: 'PR closed', tone: 'text-status-stopped' },
  'needs-you': { label: 'Needs you', counted: 'need you', tone: 'text-status-failed' },
  unpublished: { label: 'Not published', counted: 'not published', tone: 'text-status-incomplete' },
};

interface RowProps {
  readonly item: OpenBranch;
  readonly onOpen: (id: string) => void;
}

const Row = ({ item, onOpen }: RowProps) => (
  <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
    <span className={`w-24 shrink-0 font-medium ${STATES[item.state].tone}`}>
      {STATES[item.state].label}
    </span>
    <span className="min-w-0 flex-1 truncate font-mono text-foreground/80" title={item.branch}>
      {item.branch}
    </span>
    <span className="text-foreground">{item.next}</span>
    {item.link === null ? null : (
      <a
        href={item.link.href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
      >
        {item.link.label}
        <ExternalLinkIcon className="size-3" aria-hidden="true" />
      </a>
    )}
    <Button
      variant="ghost"
      size="sm"
      aria-label={`Open ${item.branch}`}
      onClick={() => {
        onOpen(item.run.id);
      }}
    >
      Open
    </Button>
  </li>
);

interface OpenBranchListProps {
  readonly branches: readonly OpenBranch[];
  readonly onOpen: (id: string) => void;
}

// Each branch with unmerged work, what to do with it, and a way to its run and its page.
export const OpenBranchList = ({ branches, onOpen }: OpenBranchListProps) => {
  const [all, setAll] = useState(false);
  const shown = all ? branches : branches.slice(0, SHOWN);
  const counts = BRANCH_ORDER.flatMap((state) => {
    const count = branches.filter((item) => item.state === state).length;
    return count === 0 ? [] : [`${count} ${STATES[state].counted}`];
  });
  return (
    <div className="flex basis-full flex-col">
      <h3 className="text-xs font-medium text-muted-foreground">
        {[`Open branches ${branches.length}`, ...counts].join(' · ')}
      </h3>
      <ul className="flex flex-col divide-y">
        {shown.map((item) => (
          <Row key={item.branch} item={item} onOpen={onOpen} />
        ))}
      </ul>
      {all || branches.length <= SHOWN ? null : (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            setAll(true);
          }}
        >
          {`Show all ${branches.length} branches`}
        </Button>
      )}
    </div>
  );
};
