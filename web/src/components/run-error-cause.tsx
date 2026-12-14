import { ArrowRightIcon } from 'lucide-react';

import { explainError, isPlanWait } from '#/shared';

import type { RunRecord } from '@/lib/types';

interface RunErrorCauseProps {
  readonly run: RunRecord;
}

// A run's error as its cause and one action. The raw error stays behind Details.
export const RunErrorCause = ({ run }: RunErrorCauseProps) => {
  if (run.error === null) {
    return null;
  }
  const cause = explainError({ error: run.error, budget: run.batch?.budget, prUrl: run.prUrl });
  // A blocked run's error is the agent's question, whatever it looks like.
  const next =
    run.status === 'blocked' && !isPlanWait(run) ? 'Answer it, then continue' : cause.action;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
      <p className="font-semibold break-words whitespace-pre-wrap">{cause.title}</p>
      {cause.explanation === null ? null : (
        <p className="text-foreground/80">{cause.explanation}</p>
      )}
      <p className="flex items-start gap-1.5 font-medium">
        <ArrowRightIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        <span>
          Next: <span>{next}</span>
        </span>
      </p>
      {cause.explanation === null ? null : (
        <details className="text-xs">
          <summary className="cursor-pointer select-none">Details</summary>
          <pre className="mt-1 font-mono break-words whitespace-pre-wrap">{run.error}</pre>
        </details>
      )}
    </div>
  );
};
