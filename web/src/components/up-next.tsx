import { formatRelative } from '#/run-view';
import type { IssueQueue, QueueEntry } from '@/lib/types';
import { cn } from '@/lib/utils';
import { SECTION_LABEL } from './section-label';

const projectName = (repo: string): string =>
  repo.split(/[\\/]/).findLast((part) => part !== '') ?? repo;

const PRIORITY_TEXT = {
  high: 'text-status-failed',
  normal: '',
  low: 'text-muted-foreground',
} as const;

interface IssueLineProps {
  readonly issue: QueueEntry;
}

const IssueLine = ({ issue }: IssueLineProps) => (
  <>
    <a href={issue.url} className="font-mono text-[0.75rem] text-primary hover:underline">
      #{issue.number}
    </a>
    <span className="min-w-0 truncate">{issue.title}</span>
    {issue.priority === 'normal' ? null : (
      <span className={cn('text-xs', PRIORITY_TEXT[issue.priority])}>{issue.priority}</span>
    )}
  </>
);

const choreDue = ({ at, now }: { at: string; now: number }) =>
  Date.parse(at) <= now
    ? 'now'
    : new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

interface RepoQueueProps {
  readonly queue: IssueQueue;
  readonly now: number;
}

const RepoQueue = ({ queue, now }: RepoQueueProps) => {
  const name = projectName(queue.repo);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-medium">{name}</span>
        <span className="text-xs text-muted-foreground">
          checked {formatRelative(queue.checkedAt, now)}
        </span>
      </div>
      {queue.ready.length === 0 && queue.blocked.length === 0 ? null : queue.ready.length === 0 ? (
        <p className="text-muted-foreground">Nothing ready to run.</p>
      ) : (
        <ol aria-label={`${name} ready issues`} className="flex list-decimal flex-col gap-1 pl-5">
          {queue.ready.map((issue) => (
            <li key={issue.number}>
              <span className="flex items-baseline gap-x-2">
                <IssueLine issue={issue} />
              </span>
            </li>
          ))}
        </ol>
      )}
      {queue.blocked.length === 0 ? null : (
        <ul aria-label={`${name} blocked issues`} className="flex flex-col gap-1">
          {queue.blocked.map((issue) => (
            <li key={issue.number} className="flex items-baseline gap-x-2 text-muted-foreground">
              <IssueLine issue={issue} />
              <span className="text-xs">
                waits for {issue.blockers.map((number) => `#${number}`).join(', ')}
              </span>
            </li>
          ))}
        </ul>
      )}
      {queue.chore === undefined ? null : (
        <p className="text-muted-foreground">
          Next chore: {queue.chore.brief}, due {choreDue({ at: queue.chore.at, now })}
        </p>
      )}
    </div>
  );
};

interface UpNextProps {
  readonly queues: readonly IssueQueue[];
  readonly project: string | null;
  readonly now: number;
}

// Each repo's agent-ready issues in the order a batch takes them, as the CLI last saved them.
export const UpNext = ({ queues, project, now }: UpNextProps) => {
  const shown = queues.filter(
    (queue) =>
      (project === null || queue.repo === project) &&
      (queue.ready.length + queue.blocked.length > 0 || queue.chore !== undefined),
  );
  if (shown.length === 0) {
    return null;
  }
  return (
    <section
      aria-label="Up next"
      className="flex flex-col gap-3 rounded-xl border bg-surface px-4 py-3 text-sm sm:px-5"
    >
      <h2 className={SECTION_LABEL}>Up next</h2>
      {shown.map((queue) => (
        <RepoQueue key={queue.repo} queue={queue} now={now} />
      ))}
    </section>
  );
};
