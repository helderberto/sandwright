import { join } from 'node:path';
import { chromium, type Page } from 'playwright';
import { CLOCK, DEVICE_SCALE, LOCALE, NOTIFY_PROMPT_KEY, TIME_ZONE } from './constants.ts';
import type { PlannedShot } from './shot-plan.ts';

// Text that shows once the runs, and the drawer's log, have loaded.
const LOADED = 'Cart totals round per line';
const PHONE_LOADED = 'Product images miss alt text';
const LOG_LOADED = 'Iteration 2/10';

const capture = async ({ page, file, shot }: { page: Page; file: string; shot: PlannedShot }) => {
  await page.clock.setFixedTime(CLOCK);
  await page.addInitScript(
    (key) => window.localStorage.setItem(key, 'dismissed'),
    NOTIFY_PROMPT_KEY,
  );
  await page.goto(shot.path);
  await page.getByText(LOADED).or(page.getByText(PHONE_LOADED)).first().waitFor();
  if (shot.path.includes('run=')) {
    await page.getByText(LOG_LOADED).first().waitFor();
  }
  await page.evaluate(() => document.fonts.ready);
  const target = shot.selector === null ? page : page.locator(shot.selector);
  await target.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
};

// A fresh browser per shot, so nothing one shot loads or stores reaches the next.
const takeShot = async ({
  origin,
  outDir,
  shot,
}: {
  origin: string;
  outDir: string;
  shot: PlannedShot;
}) => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      baseURL: origin,
      viewport: shot.viewport,
      deviceScaleFactor: DEVICE_SCALE,
      colorScheme: shot.theme,
      reducedMotion: 'reduce',
      timezoneId: TIME_ZONE,
      locale: LOCALE,
    });
    await capture({ page, file: join(outDir, shot.file), shot });
  } finally {
    await browser.close();
  }
};

// One after another, so no shot competes with another for the CPU.
export const takeShots = async ({
  origin,
  outDir,
  plan,
}: {
  origin: string;
  outDir: string;
  plan: readonly PlannedShot[];
}) =>
  plan.reduce(async (previous, shot) => {
    await previous;
    await takeShot({ origin, outDir, shot });
    console.log(`Wrote ${shot.file}`);
  }, Promise.resolve());
