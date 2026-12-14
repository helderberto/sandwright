import { nextChore, type Chore } from '#/chores';
import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { fetchChoreBranches, fetchQueue } from '#/issues';
import { DEFAULT_SETTINGS, type RunRecord } from '#/shared';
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
  options: {
    repo: string;
    labels: LabelNames;
    json: boolean;
    now: Date;
    chores?: readonly Chore[];
    branchPrefix?: string;
  };
}): Promise<string> => {
  const chores = options.chores ?? [];
  const chore =
    chores.length === 0
      ? undefined
      : nextChore({
          chores,
          repo: options.repo,
          branchPrefix: options.branchPrefix ?? DEFAULT_SETTINGS.branchPrefix,
          records: await tools.records(),
          open: await fetchChoreBranches({ gh: tools.gh, label: options.labels.chore }),
          now: options.now,
        });
  const queue = toIssueQueue({
    repo: options.repo,
    checkedAt: options.now.toISOString(),
    queue: await fetchQueue({ gh: tools.gh, labels: options.labels }),
    chore,
  });
  await tools.writeQueue(queue).catch(() => undefined);
  const stuck = stuckChains({ blocked: queue.blocked, records: await tools.records() });
  return options.json
    ? JSON.stringify(stuck.length === 0 ? queue : { ...queue, stuck }, null, 2)
    : formatQueue({ ...queue, stuck: stuck.map(({ text }) => text) }).join('\n');
};
