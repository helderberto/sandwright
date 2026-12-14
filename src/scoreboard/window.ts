export const SCOREBOARD_WINDOWS = ['1h', '24h', '7d', 'all'] as const;

const HOUR = 3_600_000;

export const WINDOW_MS = {
  '1h': HOUR,
  '24h': 24 * HOUR,
  '7d': 7 * 24 * HOUR,
  all: Infinity,
} as const;

export const isScoreboardWindow = (value: string): value is (typeof SCOREBOARD_WINDOWS)[number] =>
  SCOREBOARD_WINDOWS.some((window) => window === value);
