import type { QueuedBatch } from './types.ts';

export const batchCommand = ({ argv }: Pick<QueuedBatch, 'argv'>) => `sandwright ${argv.join(' ')}`;

// sandwright queue: a repo's pending batches, next first.
export const formatBatches = ({
  repo,
  runner,
  batches,
}: {
  repo: string;
  runner: number | null;
  batches: readonly QueuedBatch[];
}): readonly string[] => {
  if (batches.length === 0) {
    return [`Nothing queued for ${repo}. Add a batch: sandwright queue add --issues <n...>`];
  }
  const heading =
    runner === null
      ? `Queued for ${repo}, no runner yet. Start one: sandwright queue run`
      : `Queued for ${repo}, run by pid ${runner}:`;
  return [heading, ...batches.map((batch, i) => `  ${i + 1}. ${batch.id}  ${batchCommand(batch)}`)];
};
