import { RUN_ID_PATTERN } from '#/run-state';
import { matchRunId, shortRunId } from '#/shared';
import type { ActionDeps } from './types.ts';

type Expanded =
  { readonly ok: true; readonly runId: string } | { readonly ok: false; readonly reason: string };

// What the user typed, a short id, full id or a prefix of either, as the one full id it names.
export const expandRunId = async (
  id: string,
  deps: Pick<ActionDeps, 'readRecords'>,
): Promise<Expanded> => {
  if (!RUN_ID_PATTERN.test(id)) {
    return { ok: false, reason: `Invalid run id "${id}": use the id sandwright runs lists` };
  }
  const matches = matchRunId({ records: await deps.readRecords(), id });
  const [only] = matches;
  if (only === undefined) {
    return { ok: false, reason: `No run ${id}. sandwright runs lists the last seven days of runs` };
  }
  if (matches.length > 1) {
    return {
      ok: false,
      reason: [
        `"${id}" matches ${matches.length} runs. Give more of the id:`,
        ...matches.map((run) => `  ${shortRunId(run.id)}  ${run.id}`),
      ].join('\n'),
    };
  }
  return { ok: true, runId: only.id };
};
