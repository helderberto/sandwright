import { PORT_RANGE_SIZE, PORT_RANGE_START } from './constants.ts';

// What a project reads to keep its services apart from other runs'.
export const runEnv = ({ runId, slot }: { runId: string; slot: number }) => ({
  SANDWRIGHT_RUN_ID: runId,
  SANDWRIGHT_SLOT: String(slot),
  SANDWRIGHT_PORT_BASE: String(PORT_RANGE_START + slot * PORT_RANGE_SIZE),
});
