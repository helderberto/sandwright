import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { readUsage, writeUsage } from './usage-file.ts';

const usage = {
  recordedAt: '2026-12-07T15:00:00.000Z',
  fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T18:00:00.000Z' },
  sevenDay: null,
};

describe('writeUsage', () => {
  it('writes the usage, creating its folder, for readUsage', async ({ tempDir }) => {
    const path = join(tempDir, 'state', 'usage.json');

    await writeUsage({ path, usage });

    await expect(readUsage(path)).resolves.toEqual(usage);
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(usage);
  });
});

describe('readUsage', () => {
  it('reads null from a missing or malformed file', async ({ tempDir }) => {
    const path = join(tempDir, 'usage.json');
    await expect(readUsage(path)).resolves.toBeNull();
    await writeFile(path, '{"recordedAt": 1}');
    await expect(readUsage(path)).resolves.toBeNull();
    await writeFile(path, 'not json');
    await expect(readUsage(path)).resolves.toBeNull();
  });
});
