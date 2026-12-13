import { RUN_STATUS, shortRunId, type RunRecord } from '#/shared';
import { cantGoOn } from './cant-go-on.ts';
import { runMarker } from './constants.ts';

const plural = ({ count, one, many }: { count: number; one: string; many: string }) =>
  `${count} ${count === 1 ? one : many}`;

const progress = (record: RunRecord) => {
  const phase = record.phase ?? 'setup';
  const detail = record.phaseDetail === null ? '' : ` (${record.phaseDetail})`;
  return record.passes.length === 0
    ? 'Setting up.'
    : `Pass ${record.passes.length} of ${record.maxIterations}: ${phase}${detail}.`;
};

const baseStatus = ({ record, merged }: { record: RunRecord; merged: boolean }) => {
  if (merged) {
    const commits = plural({ count: record.commits ?? 0, one: 'commit', many: 'commits' });
    const passes = plural({ count: record.passes.length, one: 'pass', many: 'passes' });
    return `Merged: ${commits} over ${passes}, in ${record.prUrl ?? 'its branch'}.`;
  }
  if (cantGoOn(record)) {
    return `Stopped: ${record.status}. The comment below says why.`;
  }
  if (record.status === RUN_STATUS.done) {
    return 'Finished: its pull request waits for review.';
  }
  if (record.status === RUN_STATUS.paused) {
    return "Paused at the agent's plan limit.";
  }
  return record.status === RUN_STATUS.running ? progress(record) : `Ended: ${record.status}.`;
};

const statusLine = ({
  record,
  merged,
  discarded,
}: {
  record: RunRecord;
  merged: boolean;
  discarded: boolean;
}) => {
  if (discarded) {
    return 'Discarded: its branch and record are deleted.';
  }
  const status = baseStatus({ record, merged });
  return record.resolvedAt === null ? status : `${status} Resolved.`;
};

// The one comment a run keeps on its issue, edited in place as the run moves.
export const runningComment = ({
  record,
  merged,
  discarded = false,
}: {
  record: RunRecord;
  merged: boolean;
  discarded?: boolean;
}) =>
  [
    runMarker(record.id),
    `Working on this: run \`${shortRunId(record.id)}\`, branch \`${record.branch}\`.`,
    '',
    ...(record.prUrl === null ? [] : [`Pull request: ${record.prUrl}`, '']),
    statusLine({ record, merged, discarded }),
  ].join('\n');
