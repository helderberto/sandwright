import { fileURLToPath } from 'node:url';

// Every screenshot is taken at this instant, and the sample runs are timed against it.
export const CLOCK = '2026-12-07T15:00:00.000Z';

export const TIME_ZONE = 'UTC';

export const LOCALE = 'en-US';

export const DEVICE_SCALE = 2;

// launchd or init: always running, so live sample runs never read as interrupted.
export const ALWAYS_ALIVE_PID = 1;

export const OUT_DIR = fileURLToPath(new URL('../../docs/assets/screenshots/', import.meta.url));

export const THEMES = ['light', 'dark'] as const;

export const VIEWPORTS = {
  desktop: { width: 1440, height: 960 },
  phone: { width: 390, height: 844 },
} as const;

// The run the drawer shot opens: the running one, so it shows phases and a live log.
export const DRAWER_RUN = 'sandwright-212-cart-totals-20261207-1400';

export const SHOTS = ['desktop', 'drawer', 'rail', 'phone'] as const;

// Dismissed, so the notifications prompt doesn't cover the page.
export const NOTIFY_PROMPT_KEY = 'sandwright:notify-prompt';
