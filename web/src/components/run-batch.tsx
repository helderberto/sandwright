import { formatDuration } from '@/lib/format';
import { budgetLeft } from '@/lib/run-facts';
import type { RunRecord } from '@/lib/types';

import { Row } from './detail-row';

const LINEAGE_VERB = { retry: 'Retries', continue: 'Continues' } as const;

export const RunBatch = ({ run, now }: { readonly run: RunRecord; readonly now: number }) => {
  if (run.batch === null) {
    return null;
  }
  const left = budgetLeft({ batch: run.batch, now });
  return (
    <dl className="flex flex-col">
      <Row term="Batch">
        <span className="tabular-nums">
          {run.batch.position} of {run.batch.size}
        </span>
      </Row>
      <Row term="When done">{run.batch.merge ? 'Merges when checks pass' : 'Waits for review'}</Row>
      <Row term="Budget">
        <span className="tabular-nums">
          {left === null ? 'No budget' : `${formatDuration(left)} left`}
        </span>
      </Row>
      {run.resume === null ? null : (
        <Row term="Restart">
          <span className="tabular-nums">
            {`Resumed after restart, ${formatDuration(run.resume.gapMs)} later`}
          </span>
        </Row>
      )}
      {run.lineage === null ? null : (
        <Row term="From">
          <span className="font-mono text-[0.8125rem] break-all">
            {`${LINEAGE_VERB[run.lineage.kind]} ${run.lineage.runId}`}
          </span>
        </Row>
      )}
    </dl>
  );
};
