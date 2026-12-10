import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import type { Browser } from 'playwright';
import { FONT_FILES } from './constants.ts';
import type { RasterJob } from './plan.ts';

const require = createRequire(import.meta.url);

// Fonts travel inside the page, so the output never depends on what is installed.
export const fontCss = async (): Promise<string> => {
  const faces = await Promise.all(
    FONT_FILES.map(async ({ family, weight, path }) => {
      const data = (await readFile(require.resolve(path))).toString('base64');
      return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${data}) format('woff2')}`;
    }),
  );
  return faces.join('');
};

const render = async ({
  browser,
  job,
  css,
}: {
  browser: Browser;
  job: RasterJob;
  css: string;
}): Promise<Buffer> => {
  const page = await browser.newPage({
    viewport: { width: job.width, height: job.height },
    deviceScaleFactor: job.scale,
  });
  try {
    await page.setContent(
      `<!doctype html><meta charset="utf-8"><style>${css}html,body{margin:0;padding:0}svg{display:block}</style>${job.body}`,
    );
    await page.evaluate(async () => {
      await document.fonts.load("600 1em 'Fraunces'");
      await document.fonts.load("500 1em 'Instrument Sans'");
      await document.fonts.load("400 1em 'JetBrains Mono'");
      await document.fonts.ready;
    });
    return await page.screenshot({ omitBackground: job.transparent, type: 'png' });
  } finally {
    await page.close();
  }
};

export const renderAll = async (
  jobs: readonly RasterJob[],
): Promise<readonly { file: string; png: Buffer }[]> => {
  const css = await fontCss();
  const browser = await chromium.launch();
  try {
    return await Promise.all(
      jobs.map(async (job) => ({ file: job.file, png: await render({ browser, job, css }) })),
    );
  } finally {
    await browser.close();
  }
};
