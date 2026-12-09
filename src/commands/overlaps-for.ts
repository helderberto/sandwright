import { overlapsOf, type RunOverlap, type RunRecord } from '#/shared';

// The overlaps of one run, read fresh from the records each time a pass asks.
// Empty without records: nothing compares the runs.
export const overlapsFor = ({
  runId,
  readRecords,
}: {
  runId: string;
  readRecords: (() => Promise<readonly RunRecord[]>) | undefined;
}): { readonly overlaps?: () => Promise<readonly RunOverlap[]> } =>
  readRecords === undefined
    ? {}
    : {
        overlaps: async () =>
          overlapsOf(await readRecords().catch(() => [])).filter(
            (overlap) => overlap.runId === runId,
          ),
      };
