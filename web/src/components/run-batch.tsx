import { formatDuration } from '#/run-view';
import { budgetLeft } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { Row } from './detail-row';

const LINEAGE_VERB = { retry: 'Retries', continue: 'Continues' } as const;

interface RunBatchProps {
  readonly run: RunRecord;
  readonly now: number;
  readonly onOpen: (id: string) => void;
}

export const RunBatch = ({ run, now, onOpen }: RunBatchProps) => {
  if (run.batch === null) {
    return null;
  }
  const left = budgetLeft({ batch: run.batch, now });
  const { lineage } = run;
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
      {lineage === null ? null : (
        <Row term="From">
          <button
            type="button"
            className="rounded-sm text-left font-mono text-[0.8125rem] break-all text-primary hover:underline"
            onClick={() => {
              onOpen(lineage.runId);
            }}
          >
            {`${LINEAGE_VERB[lineage.kind]} ${lineage.runId}`}
          </button>
        </Row>
      )}
    </dl>
  );
};
