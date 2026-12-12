import { createRedact, redactRecord, triageRuns, type RunTriage } from '#/shared';
import { RUN_LIMIT, UNTRUSTED_NOTICE } from './constants.ts';
import { filterRuns, formatRun, runSummary } from './run-view.ts';
import { textResult, untrusted } from './tool-result.ts';
import type { ListRunsInput, ToolHandler } from './types.ts';

const NONE =
  'No runs match. sandwright keeps run records for seven days; runs from other machines are not here.';

const NEXT = 'Call get_run, read_log or get_diff with a run id for more.';

const ALONE: RunTriage = { attention: false, earlier: [], supersededBy: null };

export const listRuns: ToolHandler<ListRunsInput> = async ({ input, deps }) => {
  const all = await deps.readRuns();
  const closedIssues = await deps.readClosedIssues([...new Set(all.map(({ repo }) => repo))]);
  const triage = triageRuns({ runs: all, closedIssues });
  const matches = filterRuns({ runs: all, triage, ...input });
  const listed = matches.slice(0, input.limit ?? RUN_LIMIT.default);
  const redact = createRedact(deps.readSecrets([...new Set(listed.map(({ repo }) => repo))]));
  const runs = listed.map((record) =>
    runSummary(redactRecord({ record, redact }), triage.get(record.id) ?? ALONE),
  );
  const structured = { runs, total: matches.length, notice: UNTRUSTED_NOTICE };
  if (runs.length === 0) {
    return textResult({ parts: [NONE], structured });
  }
  return textResult({
    parts: [
      `${runs.length} of ${matches.length} runs, newest first. ${NEXT}`,
      untrusted(runs.map(formatRun).join('\n')),
    ],
    structured,
  });
};
