import { formatRelative } from '#/run-view';

export type Density = 'comfortable' | 'compact';
export type TimeFormat = 'relative' | 'absolute';

export interface DisplaySettings {
  readonly density: Density;
  readonly times: TimeFormat;
  readonly collapseFinished: boolean;
}

export const DISPLAY_STORAGE_KEY = 'sandwright:display';
export const DENSITIES: readonly Density[] = ['comfortable', 'compact'];
export const TIME_FORMATS: readonly TimeFormat[] = ['relative', 'absolute'];

export const DEFAULT_DISPLAY: DisplaySettings = {
  density: 'comfortable',
  times: 'relative',
  collapseFinished: false,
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
  return {
    density: pick(DENSITIES, fields.get('density')) ?? DEFAULT_DISPLAY.density,
    times: pick(TIME_FORMATS, fields.get('times')) ?? DEFAULT_DISPLAY.times,
    collapseFinished:
      typeof collapseFinished === 'boolean' ? collapseFinished : DEFAULT_DISPLAY.collapseFinished,
  };
};

export const serializeDisplay = (display: DisplaySettings): string => JSON.stringify(display);

export const formatTime = (options: {
  readonly iso: string;
  readonly now: number;
  readonly times: TimeFormat;
}): string =>
  options.times === 'relative'
    ? formatRelative(options.iso, options.now)
    : new Date(options.iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
