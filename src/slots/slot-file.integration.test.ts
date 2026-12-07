import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { createSlot, reclaimSlot } from './slot-file.ts';

const DEAD_PID = 2 ** 30;

describe('createSlot', () => {
  it('writes the holder, and refuses a slot already held', async ({ tempDir }) => {
    const path = join(tempDir, '0.json');

    await expect(createSlot({ path, holder: { pid: 1, runId: 'a' } })).resolves.toBe(true);
    await expect(createSlot({ path, holder: { pid: 2, runId: 'b' } })).resolves.toBe(false);
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({ pid: 1, runId: 'a' });
    await expect(readdir(tempDir)).resolves.toEqual(['0.json']);
  });
});

describe('reclaimSlot', () => {
  it('frees a slot whose process is dead', async ({ tempDir }) => {
    const path = join(tempDir, '0.json');
    await writeFile(path, JSON.stringify({ pid: DEAD_PID, runId: 'gone' }));

    await expect(reclaimSlot(path)).resolves.toBe(true);
    await expect(readdir(tempDir)).resolves.toEqual([]);
  });

  it('frees a slot that is not a holder file', async ({ tempDir }) => {
    const path = join(tempDir, '0.json');
    await writeFile(path, 'garbage');

    await expect(reclaimSlot(path)).resolves.toBe(true);
  });

  it('keeps a slot whose process is alive', async ({ tempDir }) => {
    const path = join(tempDir, '0.json');
    await writeFile(path, JSON.stringify({ pid: process.pid, runId: 'live' }));

    await expect(reclaimSlot(path)).resolves.toBe(false);
    await expect(readdir(tempDir)).resolves.toEqual(['0.json']);
  });

  it('does nothing when the slot is free', async ({ tempDir }) => {
    await expect(reclaimSlot(join(tempDir, '0.json'))).resolves.toBe(false);
  });
});
