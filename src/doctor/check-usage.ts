import { USAGE_STALE_MS, usageLine } from '#/usage';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'plan-usage';
const LABEL = 'Plan usage';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const SETUP = `add "statusLine": {"type": "command", "command": "sandwright statusline"} to ~/.claude/settings.json`;

const age = (ms: number) => {
  if (ms < HOUR) {
    return `${Math.floor(ms / MINUTE)}m`;
  }
  return ms < DAY ? `${Math.floor(ms / HOUR)}h` : `${Math.floor(ms / DAY)}d`;
};

// Whether sandwright statusline records the Claude plan usage the dashboard shows.
export const checkUsage = async ({
  path,
  now,
  readUsage,
}: Pick<DoctorDeps, 'readUsage'> & { path: string; now: Date }): Promise<CheckResult> => {
  const usage = await readUsage(path);
  if (usage === null) {
    return warn({
      id: ID,
      label: LABEL,
      detail: 'not recorded: the dashboard cannot show how close the plan limit is',
      fix: SETUP,
    });
  }
  const elapsed = now.getTime() - Date.parse(usage.recordedAt);
  if (elapsed > USAGE_STALE_MS) {
    return warn({
      id: ID,
      label: LABEL,
      detail: `last recorded ${age(elapsed)} ago: Claude Code has not run its status line since`,
      fix: `open Claude Code to refresh it, or check ~/.claude/settings.json still runs sandwright statusline`,
    });
  }
  return ok({
    id: ID,
    label: LABEL,
    detail: `recorded ${age(elapsed)} ago by sandwright statusline: ${usageLine(usage)}`,
  });
};
