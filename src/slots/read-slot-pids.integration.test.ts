import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { readSlotPids } from './read-slot-pids.ts';

describe('readSlotPids', () => {
  it("reads each slot holder's pid, skipping drafts and broken files", async ({ tempDir }) => {
    await writeFile(join(tempDir, '0.json'), JSON.stringify({ pid: 11, runId: 'a' }));
    await writeFile(join(tempDir, '1.json'), 'garbage');
    await writeFile(join(tempDir, '.draft.tmp'), JSON.stringify({ pid: 12, runId: 'b' }));

    await expect(readSlotPids(tempDir)).resolves.toEqual([11]);
  });

  it('reads none from a missing folder', async ({ tempDir }) => {
    await expect(readSlotPids(join(tempDir, 'none'))).resolves.toEqual([]);
  });
});
