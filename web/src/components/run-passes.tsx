import { ChevronRightIcon } from 'lucide-react';
import { useState } from 'react';

import { formatDuration } from '#/run-view';
import type { PassReason, RunPass, RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

const REASON_LABEL: Record<PassReason, string> = {
  first: 'First pass',
  'check-failed': 'A check failed',
  'review-changes': 'Review asked for changes',
  continue: 'Continued run',
  handoff: 'Context filled up, fresh agent',
};

// A pass with no end is still working only while its run is.
const passDuration = ({ pass, run, now }: { pass: RunPass; run: RunRecord; now: number }) => {
  const end =
    pass.endedAt === null ? (run.status === 'running' ? now : null) : Date.parse(pass.endedAt);
  return end === null ? null : formatDuration(end - Date.parse(pass.startedAt));
};

interface PassProps {
  readonly pass: RunPass;
  readonly duration: string | null;
}

const Pass = ({ pass, duration }: PassProps) => {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        className="flex w-full min-w-0 items-center gap-1.5 rounded-sm py-1.5 text-left text-sm hover:bg-accent/70"
        onClick={() => {
          setOpen(!open);
        }}
      >
        <ChevronRightIcon
          className={cn('size-3.5 shrink-0 transition-transform', open && 'rotate-90')}
          aria-hidden="true"
        />
        <span className="font-medium tabular-nums">Pass {pass.number}</span>
        <span className="text-muted-foreground">· {REASON_LABEL[pass.reason]}</span>
        {duration === null ? null : (
          <span className="ml-auto text-muted-foreground tabular-nums">{duration}</span>
        )}
      </button>
      {open ? (
        <pre className="mt-1 mb-2 max-h-96 overflow-y-auto rounded-md border bg-muted/50 p-3 font-mono text-xs break-words whitespace-pre-wrap">
          {pass.prompt}
        </pre>
      ) : null}
    </li>
  );
};

interface RunPassesProps {
  readonly run: RunRecord;
  readonly now: number;
}

// Each agent pass, opening to the prompt it got: the task, then a failed check's output.
export const RunPasses = ({ run, now }: RunPassesProps) => {
  if (run.passes.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="run-passes-title">
      <h3 id="run-passes-title" className="mb-1 text-xs text-muted-foreground">
        Passes
      </h3>
      <ol className="flex flex-col">
        {run.passes.map((pass) => (
          <Pass key={pass.number} pass={pass} duration={passDuration({ pass, run, now })} />
        ))}
      </ol>
    </section>
  );
};
