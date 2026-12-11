import { formatRelative } from '#/run-view';

export type Density = 'comfortable' | 'compact';
export type TimeFormat = 'relative' | 'absolute';
// How wide every page grows: the whole screen, or a centered column.
export type PageWidth = 'wide' | 'compact';
// Scales every page: the whole UI is sized from the root font size.
export type TextSize = 'small' | 'default' | 'large';

export interface DisplaySettings {
  readonly density: Density;
  readonly width: PageWidth;
  readonly textSize: TextSize;
  readonly times: TimeFormat;
  readonly collapseFinished: boolean;
  readonly utc: boolean;
}

export const DISPLAY_STORAGE_KEY = 'sandwright:display';
export const DENSITIES: readonly Density[] = ['comfortable', 'compact'];
export const TIME_FORMATS: readonly TimeFormat[] = ['relative', 'absolute'];
export const PAGE_WIDTHS: readonly PageWidth[] = ['wide', 'compact'];
export const TEXT_SIZES: readonly TextSize[] = ['small', 'default', 'large'];

export const DEFAULT_DISPLAY: DisplaySettings = {
  density: 'comfortable',
  width: 'wide',
  textSize: 'default',
  times: 'relative',
  collapseFinished: false,
  utc: false,
};

const parseJson = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const pick = <T extends string>(options: readonly T[], value: unknown): T | undefined =>
  options.find((option) => option === value);

export const parseDisplay = (value: string | null): DisplaySettings => {
  const raw = value === null ? null : parseJson(value);
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return DEFAULT_DISPLAY;
  }
  const fields = new Map(Object.entries(raw));
  const collapseFinished = fields.get('collapseFinished');
  const utc = fields.get('utc');
  return {
    density: pick(DENSITIES, fields.get('density')) ?? DEFAULT_DISPLAY.density,
    width: pick(PAGE_WIDTHS, fields.get('width')) ?? DEFAULT_DISPLAY.width,
    textSize: pick(TEXT_SIZES, fields.get('textSize')) ?? DEFAULT_DISPLAY.textSize,
    times: pick(TIME_FORMATS, fields.get('times')) ?? DEFAULT_DISPLAY.times,
    collapseFinished:
      typeof collapseFinished === 'boolean' ? collapseFinished : DEFAULT_DISPLAY.collapseFinished,
    utc: typeof utc === 'boolean' ? utc : DEFAULT_DISPLAY.utc,
  };
};

export const serializeDisplay = (display: DisplaySettings): string => JSON.stringify(display);

export const timeZoneFor = (utc: boolean): string | undefined => (utc ? 'UTC' : undefined);

export const formatTime = (options: {
  readonly iso: string;
  readonly now: number;
  readonly times: TimeFormat;
  readonly utc?: boolean;
}): string =>
  options.times === 'relative'
    ? formatRelative(options.iso, options.now)
    : new Date(options.iso).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: timeZoneFor(options.utc === true),
      });

// The exact time, to the second, such as "Dec 7, 23:30:05".
export const formatStamp = (options: { readonly iso: string; readonly utc: boolean }): string =>
  new Date(options.iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: timeZoneFor(options.utc),
  });
