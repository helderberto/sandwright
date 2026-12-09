import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { fetchQueue } from '#/issues';
import type { RunRecord } from '#/shared';
import { stuckChains } from '#/run-view';
import { formatQueue, toIssueQueue, type IssueQueue } from '#/queue';

// sandwright runs --next: the repo's ready issues in the order a batch would take them.
// It saves them too, so the dashboard's Up next matches what was printed.
export const runsNext = async ({
  tools,
  options,
}: {
  tools: {
    gh: Exec;
    writeQueue: (queue: IssueQueue) => Promise<void>;
    records: () => Promise<readonly RunRecord[]>;
  };
  options: { repo: string; labels: LabelNames; json: boolean; now: Date };
}): Promise<string> => {
  const queue = toIssueQueue({
    repo: options.repo,
    checkedAt: options.now.toISOString(),
    queue: await fetchQueue({ gh: tools.gh, labels: options.labels }),
  });
  await tools.writeQueue(queue).catch(() => undefined);
  const stuck = stuckChains({ blocked: queue.blocked, records: await tools.records() });
  return options.json
    ? JSON.stringify(stuck.length === 0 ? queue : { ...queue, stuck }, null, 2)
    : formatQueue({ ...queue, stuck: stuck.map(({ text }) => text) }).join('\n');
};
