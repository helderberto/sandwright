import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { it } from '#/test-support';

import { readReports, saveReport } from './report-history.ts';
import type { Report } from './types.ts';

const report: Report = {
  needsYou: ['#7 Search: blocked'],
  merged: [],
  reverted: [],
  flaky: [],
  costUsd: 1.5,
  firstTry: { merged: 0, firstTry: 0 },
};

describe('report history', () => {
  it('has no reports before the first', async ({ tempDir }) => {
    expect(await readReports(join(tempDir, 'reports.json'))).toEqual([]);
  });

  it('keeps reports newest first, and only the last few days', async ({ tempDir }) => {
    const file = join(tempDir, 'state', 'reports.json');
    for (const day of [1, 2, 3, 4]) {
      await saveReport({ file, keep: 3, entry: { at: `2026-01-0${day}T08:00:00.000Z`, report } });
    }

    expect((await readReports(file)).map(({ at }) => at)).toEqual([
      '2026-01-04T08:00:00.000Z',
      '2026-01-03T08:00:00.000Z',
      '2026-01-02T08:00:00.000Z',
    ]);
  });

  it('reads an unreadable or malformed file as no reports', async ({ tempDir }) => {
    const file = join(tempDir, 'reports.json');
    await writeFile(file, 'not json');
    expect(await readReports(file)).toEqual([]);

    await writeFile(file, JSON.stringify({ reports: [{ at: 3 }, { at: 'x', report: 1 }] }));
    expect(await readReports(file)).toEqual([]);
  });
});
