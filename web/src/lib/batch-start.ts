const DAY = 24 * 60 * 60 * 1000;

interface BatchStart {
  readonly iso: string;
  readonly now: number;
  readonly timeZone?: string;
}

const dayKey = (time: number, timeZone: string | undefined): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(time);

const clock = (time: number, timeZone: string | undefined): string =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(time);

const date = (time: number, timeZone: string | undefined): string =>
  new Intl.DateTimeFormat('en-US', { timeZone, month: 'short', day: 'numeric' }).format(time);

// A batch's start as "Today 16:16", "Yesterday 21:52" or "Dec 5, 19:05".
export const formatBatchStart = ({ iso, now, timeZone }: BatchStart): string => {
  const time = Date.parse(iso);
  const day = dayKey(time, timeZone);
  const today = dayKey(now, timeZone);
  const yesterday = new Date(Date.parse(today) - DAY).toISOString().slice(0, 10);
  const at = clock(time, timeZone);
  if (day === today) {
    return `Today ${at}`;
  }
  return day === yesterday ? `Yesterday ${at}` : `${date(time, timeZone)}, ${at}`;
};
