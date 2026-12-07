import { formatClock } from './plan-limit';
import type { PlanUsage, UsageWindow } from './types';

// Mirrors USAGE_STALE_MS in src/usage/constants.ts.
const STALE_MS = 60 * 60 * 1000;

const formatWeekday = (iso: string, timeZone?: string): string =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone }).format(Date.parse(iso));

const windowText = ({
  label,
  window,
  resets,
}: {
  label: string;
  window: UsageWindow;
  resets: string;
}): string => `${label}: ${Math.round(window.usedPercentage)}%, resets ${resets}`;

// The machine strip's plan usage line, such as "5h: 62%, resets 18:00 · week: 30%, resets Mon".
export const usageText = (usage: PlanUsage, timeZone?: string): string =>
  [
    usage.fiveHour === null
      ? null
      : windowText({
          label: '5h',
          window: usage.fiveHour,
          resets: formatClock(usage.fiveHour.resetsAt, timeZone),
        }),
    usage.sevenDay === null
      ? null
      : windowText({
          label: 'week',
          window: usage.sevenDay,
          resets: formatWeekday(usage.sevenDay.resetsAt, timeZone),
        }),
  ]
    .filter((part) => part !== null)
    .join(' · ');

export const isUsageStale = (usage: PlanUsage, now: number): boolean =>
  now - Date.parse(usage.recordedAt) > STALE_MS;
