import type { PlanUsage, UsageWindow } from './types.ts';

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null;

// Claude Code gives resets_at in Unix epoch seconds.
const windowFrom = (value: unknown): UsageWindow | null =>
  isRecord(value) &&
  typeof value.used_percentage === 'number' &&
  typeof value.resets_at === 'number'
    ? {
        usedPercentage: value.used_percentage,
        resetsAt: new Date(value.resets_at * 1000).toISOString(),
      }
    : null;

// The rate_limits of a status line's input. Null when it holds no window.
export const planUsageFrom = ({ input, now }: { input: unknown; now: Date }): PlanUsage | null => {
  const limits = isRecord(input) && isRecord(input.rate_limits) ? input.rate_limits : {};
  const fiveHour = windowFrom(limits.five_hour);
  const sevenDay = windowFrom(limits.seven_day);
  if (fiveHour === null && sevenDay === null) {
    return null;
  }
  return { recordedAt: now.toISOString(), fiveHour, sevenDay };
};

export const isPlanUsage = (value: unknown): value is PlanUsage =>
  isRecord(value) &&
  typeof value.recordedAt === 'string' &&
  [value.fiveHour, value.sevenDay].every(
    (window) =>
      window === null ||
      (isRecord(window) &&
        typeof window.usedPercentage === 'number' &&
        typeof window.resetsAt === 'string'),
  );
