import {
  COST_LABEL,
  FAIL_FIRST_LABEL,
  failFirstAnswer,
  formatCost,
  runAgent,
  runCost,
  shortRunId,
} from '#/shared';

import { formatDuration, runDuration } from '#/run-view';
import { formatTokens } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { formatStamp } from '@/lib/display';
import { mainCheckText } from '@/lib/main-check';

import { useDisplay } from './display-context';
import { Path, Row } from './detail-row';

interface WhenProps {
  readonly iso: string | null;
}

const When = ({ iso }: WhenProps) => {
  const { utc } = useDisplay();
  return iso === null ? (
    <span className="text-muted-foreground">—</span>
  ) : (
    <time dateTime={iso} className="tabular-nums">
      {formatStamp({ iso, utc })}
    </time>
  );
};

interface RunDetailsProps {
  readonly run: RunRecord;
  readonly now: number;
}

export const RunDetails = ({ run, now }: RunDetailsProps) => {
  const duration = runDuration(run, now);
  const cost = runCost(run);
  return (
    <div className="flex flex-col">
      <dl className="flex flex-col">
        <Row term="ID">
          <Path value={shortRunId(run.id)} copy="Copy run id" />
        </Row>
        <Row term="Branch">
          <Path value={run.branch} copy="Copy branch" />
        </Row>
        <Row term="Repo">
          <Path value={run.repo} copy="Copy repo path" />
        </Row>
        {run.brief === '' ? null : (
          <Row term="Brief">
            <Path value={run.brief} copy="Copy brief path" />
          </Row>
        )}
        <Row term="Log file">
          <Path value={run.logPath} copy="Copy log path" />
        </Row>
      </dl>
      <div className="mt-2 grid border-t pt-2 sm:grid-cols-2 sm:gap-x-6">
        <dl>
          <Row term="Agent">{runAgent(run)}</Row>
          <Row term="Model">{run.model}</Row>
          <Row term="Sandbox">
            {run.sandbox}, {run.maxIterations} iterations max
          </Row>
          <Row term="Commits">
            <span className="tabular-nums">{run.commits ?? '—'}</span>
          </Row>
          {run.usage === null ? null : (
            <Row term="Tokens">
              <span className="tabular-nums">
                {`${formatTokens(run.usage.inputTokens)} in, ${formatTokens(run.usage.outputTokens)} out`}
              </span>
            </Row>
          )}
          {cost === null ? null : (
            <Row term="Cost">
              <span className="tabular-nums">{`${formatCost(cost)}, ${COST_LABEL}`}</span>
            </Row>
          )}
          {run.failFirst === null ? null : (
            <Row term={FAIL_FIRST_LABEL}>{failFirstAnswer(run.failFirst)}</Row>
          )}
          {run.mainCheck == null ? null : (
            <Row term="Main">
              <span>{`checked after merge: ${mainCheckText(run.mainCheck)}`}</span>
            </Row>
          )}
          <Row term="Process">
            <span className="font-mono text-[0.8125rem] tabular-nums">{run.pid}</span>
          </Row>
        </dl>
        <dl>
          <Row term="Queued">
            <When iso={run.queuedAt} />
          </Row>
          <Row term="Started">
            <When iso={run.startedAt} />
          </Row>
          <Row term="Finished">
            <When iso={run.finishedAt} />
          </Row>
          <Row term={run.status === 'running' ? 'Elapsed' : 'Duration'}>
            <span className="tabular-nums">
              {duration === null ? '—' : formatDuration(duration)}
            </span>
          </Row>
        </dl>
      </div>
    </div>
  );
};
