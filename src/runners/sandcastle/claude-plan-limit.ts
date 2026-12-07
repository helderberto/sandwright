import { PlanLimitError, type PlanLimit } from '#/shared';

// Claude Code's wordings: "Claude AI usage limit reached|<epoch>", "5-hour limit reached ∙ resets
// 6pm", "You've hit your limit · resets 6pm (Europe/Lisbon)", "Your limit will reset at 6pm".
const LIMIT = /usage limit reached|limit reached\s*[∙·•]|hit your (?:usage )?limit/i;
const EPOCH = /limit reached\|(\d{9,})/i;
const RESET =
  /\bresets?(?:\s+at)?\s+(?:([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?:\s*\(([\w/+-]+)\))?/i;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MINUTE_MS = 60_000;

interface WallTime {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
}

const wallTime = ({ ms, zone }: { ms: number; zone: string }): WallTime => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(ms);
  const part = (type: string) => Number(parts.find((found) => found.type === type)?.value);
  return {
    year: part('year'),
    month: part('month'),
    day: part('day'),
    hour: part('hour'),
    minute: part('minute'),
  };
};

const asUtc = ({ year, month, day, hour, minute }: WallTime) =>
  Date.UTC(year, month - 1, day, hour, minute);

const zoneOffset = ({ ms, zone }: { ms: number; zone: string }) =>
  asUtc(wallTime({ ms, zone })) - Math.floor(ms / MINUTE_MS) * MINUTE_MS;

// The instant a wall-clock time in the zone stands for, right across a DST change too.
const toInstant = ({ wall, zone }: { wall: WallTime; zone: string }) => {
  const guess = asUtc(wall);
  return guess - zoneOffset({ ms: guess - zoneOffset({ ms: guess, zone }), zone });
};

const isZone = (zone: string) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

const hour24 = ({ hour, meridiem }: { hour: number; meridiem: string | undefined }) => {
  if (meridiem === undefined) {
    return hour;
  }
  return (hour % 12) + (meridiem.toLowerCase() === 'pm' ? 12 : 0);
};

// The next time the message's clock time comes round, after now.
const resetFromClock = ({
  match,
  now,
  localZone,
}: {
  match: RegExpMatchArray;
  now: Date;
  localZone: string;
}) => {
  const [, monthName, dayText, hourText, minuteText, meridiem, named] = match;
  const zone = named !== undefined && isZone(named) ? named : localZone;
  const today = wallTime({ ms: now.getTime(), zone });
  const month = monthName === undefined ? -1 : MONTHS.indexOf(monthName.toLowerCase());
  const wall = {
    ...today,
    ...(month === -1 ? {} : { month: month + 1, day: Number(dayText) }),
    hour: hour24({ hour: Number(hourText), meridiem }),
    minute: Number(minuteText ?? 0),
  };
  const first = toInstant({ wall, zone });
  if (first > now.getTime()) {
    return first;
  }
  const later = month === -1 ? { ...wall, day: wall.day + 1 } : { ...wall, year: wall.year + 1 };
  return toInstant({ wall: later, zone });
};

// Null when the text isn't a plan limit. A limit without a time it resets has resetAt null.
export const claudePlanLimit = ({
  text,
  now,
  localZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
}: {
  text: string;
  now: Date;
  localZone?: string;
}): PlanLimit | null => {
  if (!LIMIT.test(text)) {
    return null;
  }
  const epoch = EPOCH.exec(text);
  if (epoch?.[1] !== undefined) {
    return { resetAt: new Date(Number(epoch[1]) * 1000).toISOString() };
  }
  const clock = RESET.exec(text);
  if (clock === null) {
    return { resetAt: null };
  }
  return { resetAt: new Date(resetFromClock({ match: clock, now, localZone })).toISOString() };
};

// The agent's error, or a PlanLimitError when it stopped at the plan limit.
export const asPlanLimit = ({ error, now }: { error: unknown; now: Date }): unknown => {
  const limit = error instanceof Error ? claudePlanLimit({ text: error.message, now }) : null;
  return limit === null ? error : new PlanLimitError(limit);
};
