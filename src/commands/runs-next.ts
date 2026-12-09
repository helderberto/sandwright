import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { fetchQueue } from '#/issues';
import { formatQueue, toIssueQueue, type IssueQueue } from '#/queue';

// sandwright runs --next: the repo's ready issues in the order a batch would take them.
// It saves them too, so the dashboard's Up next matches what was printed.
export const runsNext = async ({
  tools,
  options,
}: {
  tools: { gh: Exec; writeQueue: (queue: IssueQueue) => Promise<void> };
  options: { repo: string; labels: LabelNames; json: boolean; now: Date };
}): Promise<string> => {
  const queue = toIssueQueue({
    repo: options.repo,
    checkedAt: options.now.toISOString(),
    queue: await fetchQueue({ gh: tools.gh, labels: options.labels }),
  });
  await tools.writeQueue(queue).catch(() => undefined);
  return options.json ? JSON.stringify(queue, null, 2) : formatQueue(queue).join('\n');
};
