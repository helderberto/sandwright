import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { endRunComment } from '#/notes';
import { errorMessage, RUN_STATUS, type RunRecord } from '#/shared';
import { hasBlockedRun } from './has-blocked-run.ts';
import type { ActionDeps } from './types.ts';

// Notes never stop an action: a failed edit is only warned about.
export const createEndComment =
  ({
    gh,
    warn,
    labels,
    readRecords,
  }: {
    gh: (repo: string) => Exec;
    warn: (message: string) => void;
    labels: (repo: string) => Promise<LabelNames>;
    readRecords: () => Promise<readonly RunRecord[]>;
  }): ActionDeps['endComment'] =>
  async ({ record, discarded }) => {
    const issue = record.issue?.number;
    if (issue === undefined) {
      return;
    }
    await endRunComment({
      gh: gh(record.repo),
      record,
      ...(discarded === undefined ? {} : { discarded }),
    }).catch((error: unknown) => {
      warn(`notes: ${errorMessage(error)}`);
    });
    if (record.status !== RUN_STATUS.blocked) {
      return;
    }
    // Left on the issue, the label makes the watch skip it for good.
    await (async () => {
      if (hasBlockedRun({ records: await readRecords(), issue, except: record.id })) {
        return;
      }
      const { waiting } = await labels(record.repo);
      await gh(record.repo)(['issue', 'edit', String(issue), '--remove-label', waiting]);
    })().catch((error: unknown) => {
      warn(`label: ${errorMessage(error)}`);
    });
  };
