export type LogLevel = 'info' | 'warning' | 'error';
export type LevelFilter = LogLevel | 'all';

export const LEVEL_FILTERS: readonly LevelFilter[] = ['all', 'info', 'warning', 'error'];

const ERROR = /\b(error|fatal|failed|failure)\b|\bexit [1-9]\d*\b/i;
const WARNING = /\bwarn(ing)?\b/i;

export const logLevel = (line: string): LogLevel => {
  if (ERROR.test(line)) {
    return 'error';
  }
  return WARNING.test(line) ? 'warning' : 'info';
};

export const isLevelFilter = (value: string): value is LevelFilter =>
  LEVEL_FILTERS.some((level) => level === value);

export const filterByLevel = (options: {
  readonly lines: readonly string[];
  readonly level: LevelFilter;
}): readonly string[] =>
  options.level === 'all'
    ? options.lines
    : options.lines.filter((line) => logLevel(line) === options.level);
