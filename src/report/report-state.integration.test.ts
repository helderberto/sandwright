import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { it } from '#/test-support';

import { readLastSent, writeLastSent } from './report-state.ts';

describe('report state', () => {
  it('has sent nothing before the first report', async ({ tempDir }) => {
    expect(await readLastSent(join(tempDir, 'report.json'))).toBeNull();
  });

  it('remembers the last send across restarts', async ({ tempDir }) => {
    const file = join(tempDir, 'state', 'report.json');
    await writeLastSent({ file, at: '2026-01-10T08:00:00.000Z' });

    expect(await readLastSent(file)).toBe('2026-01-10T08:00:00.000Z');
  });

  it('treats an unreadable file as nothing sent', async ({ tempDir }) => {
    const file = join(tempDir, 'report.json');
    await writeFile(file, 'not json');

    expect(await readLastSent(file)).toBeNull();
  });
});
