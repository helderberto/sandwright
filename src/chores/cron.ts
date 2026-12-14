const ALIASES: Readonly<Record<string, string>> = {
  daily: '0 0 * * *',
  weekly: '0 0 * * 1',
};

// How far a search for an occurrence goes before the expression counts as never.
const HORIZON_YEARS = 5;
const MINUTE_MS = 60_000;

interface Field {
  readonly values: ReadonlySet<number>;
  readonly any: boolean;
}

interface Cron {
  readonly minute: Field;
  readonly hour: Field;
  readonly day: Field;
  readonly month: Field;
  readonly weekday: Field;
}

const RANGES = [
  { name: 'minute', min: 0, max: 59 },
  { name: 'hour', min: 0, max: 23 },
  { name: 'day', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12 },
  { name: 'weekday', min: 0, max: 7 },
] as const;

const invalid = (every: string, why: string) =>
  new Error(`every "${every}" is not daily, weekly or a cron expression: ${why}`);

const toInt = ({ text, every }: { text: string; every: string }) => {
  if (!/^\d+$/.test(text)) {
    throw invalid(every, `"${text}" is not a number`);
  }
  return Number(text);
};

const parseField = ({
  text,
  min,
  max,
  every,
}: {
  text: string;
  min: number;
  max: number;
  every: string;
}): Field => {
  const values = text.split(',').flatMap((part) => {
    const [range = '', step, extra] = part.split('/');
    const size = step === undefined ? 1 : toInt({ text: step, every });
    if (extra !== undefined || size < 1) {
      throw invalid(every, `bad step in "${part}"`);
    }
    const [from, to] =
      range === '*'
        ? [min, max]
        : range.includes('-')
          ? range.split('-').map((end) => toInt({ text: end, every }))
          : [
              toInt({ text: range, every }),
              step === undefined ? toInt({ text: range, every }) : max,
            ];
    if (from === undefined || to === undefined || from < min || to > max || from > to) {
      throw invalid(every, `"${part}" is outside ${min}-${max}`);
    }
    return Array.from({ length: Math.floor((to - from) / size) + 1 }, (_, i) => from + i * size);
  });
  return { values: new Set(values), any: text === '*' };
};

export const parseEvery = (every: string): Cron => {
  const fields = (ALIASES[every.trim()] ?? every).trim().split(/\s+/);
  if (fields.length !== RANGES.length) {
    throw invalid(every, 'a cron expression has 5 fields');
  }
  const [minute, hour, day, month, weekday] = fields.map((text, i) =>
    parseField({ text, min: RANGES[i]?.min ?? 0, max: RANGES[i]?.max ?? 0, every }),
  );
  if (!minute || !hour || !day || !month || !weekday) {
    throw invalid(every, 'a cron expression has 5 fields');
  }
  return { minute, hour, day, month, weekday };
};

const dayMatches = ({ cron, date }: { cron: Cron; date: Date }) => {
  const weekday =
    cron.weekday.values.has(date.getDay()) || (date.getDay() === 0 && cron.weekday.values.has(7));
  const day = cron.day.values.has(date.getDate());
  // Like cron: when both are restricted, either one matches.
  return cron.day.any || cron.weekday.any ? day && weekday : day || weekday;
};

const floorMinute = (date: Date) => new Date(Math.floor(date.getTime() / MINUTE_MS) * MINUTE_MS);

const at = (date: Date, fields: readonly [number, number, number, number, number]) =>
  new Date(fields[0], fields[1], fields[2], fields[3], fields[4]);

type Direction = 1 | -1;

// The step to the nearest minute that could match once a field is off, in either direction.
const skip = ({ cron, date, dir }: { cron: Cron; date: Date; dir: Direction }): Date | null => {
  const [y, mo, d, h, mi] = [
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
  ] as const;
  if (!cron.month.values.has(mo + 1)) {
    return dir === 1 ? at(date, [y, mo + 1, 1, 0, 0]) : at(date, [y, mo, 0, 23, 59]);
  }
  if (!dayMatches({ cron, date })) {
    return dir === 1 ? at(date, [y, mo, d + 1, 0, 0]) : at(date, [y, mo, d - 1, 23, 59]);
  }
  if (!cron.hour.values.has(h)) {
    return dir === 1 ? at(date, [y, mo, d, h + 1, 0]) : at(date, [y, mo, d, h - 1, 59]);
  }
  if (!cron.minute.values.has(mi)) {
    return at(date, [y, mo, d, h, mi + dir]);
  }
  return null;
};

const search = ({
  cron,
  from,
  dir,
  limit,
}: {
  cron: Cron;
  from: Date;
  dir: Direction;
  limit: Date;
}): Date => {
  const moved = skip({ cron, date: from, dir });
  if (moved === null) {
    return from;
  }
  if (dir === 1 ? moved > limit : moved < limit) {
    throw new Error('no time matches');
  }
  return search({ cron, from: moved, dir, limit });
};

const horizon = ({ now, dir }: { now: Date; dir: Direction }) =>
  new Date(now.getFullYear() + dir * HORIZON_YEARS, now.getMonth(), now.getDate());

// The last time the schedule fired, at or before now. Throws when it never fired in five years.
export const previousOccurrence = ({ every, now }: { every: string; now: Date }): Date =>
  search({
    cron: parseEvery(every),
    from: floorMinute(now),
    dir: -1,
    limit: horizon({ now, dir: -1 }),
  });

// The first time the schedule fires after now. Throws when it never does in five years.
export const nextOccurrence = ({ every, now }: { every: string; now: Date }): Date =>
  search({
    cron: parseEvery(every),
    from: new Date(floorMinute(now).getTime() + MINUTE_MS),
    dir: 1,
    limit: horizon({ now, dir: 1 }),
  });
