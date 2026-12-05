import type { RunRecord } from '#/shared';
import { writeRunRecord } from './run-store.ts';
import type { SaveRecord } from './track-run.ts';

// The dashboard is a view: failing to record a run must never fail the run.
export const createSaveRecord =
  ({ dir, warn }: { dir: string; warn: (message: string) => void }): SaveRecord =>
  async (record: RunRecord) => {
    try {
      await writeRunRecord({ dir, record });
    } catch (error) {
      warn(
        `warning: could not record ${record.id} for the dashboard: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };
