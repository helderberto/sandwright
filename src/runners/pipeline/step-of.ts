import { stepFor } from '#/routes';
import type { ChecksRun } from './types.ts';

// The agent and model of the pass after `failed` failed ones. Empty when the run names none.
export const stepOf = ({ run, failed }: { run: ChecksRun; failed: number }) =>
  run.agent === undefined || run.model === undefined
    ? {}
    : stepFor({ run: { ...run, agent: run.agent, model: run.model }, failed });
