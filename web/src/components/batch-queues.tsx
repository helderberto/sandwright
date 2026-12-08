import type { BatchQueue } from '@/lib/machine-types';

const projectName = (repo: string): string =>
  repo.split(/[\\/]/).findLast((part) => part !== '') ?? repo;

const RepoBatches = ({ queue }: { readonly queue: BatchQueue }) => {
  const name = projectName(queue.repo);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-medium">Batch queue · {name}</span>
        <span className="text-muted-foreground">
          {queue.runner === null ? 'waiting: sandwright queue run' : `runner pid ${queue.runner}`}
        </span>
      </div>
      <ol aria-label={`${name} queued batches`} className="flex list-decimal flex-col gap-0.5 pl-5">
        {queue.batches.map((batch) => (
          <li key={batch.id} className="truncate font-mono text-[0.7rem]">
            {batch.argv.join(' ')}
          </li>
        ))}
      </ol>
    </div>
  );
};

// sandwright queue's waiting batches, under the machine strip. Nothing shows while none waits.
export const BatchQueues = ({ queues }: { readonly queues: readonly BatchQueue[] }) => {
  if (queues.length === 0) {
    return null;
  }
  return (
    <div className="mt-2 flex flex-col gap-2 text-xs">
      {queues.map((queue) => (
        <RepoBatches key={queue.repo} queue={queue} />
      ))}
    </div>
  );
};
