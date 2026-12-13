import type { SaveRecord } from '#/run-state';
import { errorMessage } from '#/shared';
import { withLanded, withRecord } from './batch-file.ts';
import { updateBatchSync, writeBatchSync } from './batch-store.ts';
import type { BatchFile } from './types.ts';

const isoNow = () => new Date().toISOString();

// Keeps the batch's file in step with its runs. Like the records, it must never fail the batch.
export const trackBatch = ({
  dir,
  batch,
  warn,
  now = isoNow,
}: {
  dir: string;
  batch: BatchFile;
  warn: (message: string) => void;
  now?: () => string;
}) => {
  const attempt = (write: () => void) => {
    try {
      write();
    } catch (error) {
      warn(
        `warning: couldn't save batch ${batch.id}, so sandwright resume can't pick it up: ${errorMessage(error)}`,
      );
    }
  };
  const update = (change: (saved: BatchFile) => BatchFile) =>
    attempt(() =>
      updateBatchSync({
        dir,
        id: batch.id,
        change: (saved) => ({ ...change(saved), updatedAt: now() }),
      }),
    );
  attempt(() => writeBatchSync({ dir, batch }));
  return {
    save:
      (save: SaveRecord): SaveRecord =>
      async (record) => {
        await save(record);
        update((saved) => withRecord({ batch: saved, record }));
      },
    landed: (runIds: readonly string[]) => update((saved) => withLanded({ batch: saved, runIds })),
    stop: () => update((saved) => ({ ...saved, stopped: true })),
    end: () => update((saved) => ({ ...saved, endedAt: now() })),
    nextCheck: (at: string) => update((saved) => ({ ...saved, nextCheckAt: at })),
  };
};

export type BatchTracker = ReturnType<typeof trackBatch>;
