import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { takeMainChanges } from './take-main-changes.ts';
import { writeMainChange } from './write-main-change.ts';

const change = { pr: 'https://github.com/me/app/pull/9', title: 'Rename load', files: ['a.ts'] };

describe('main changes for running runs', () => {
  it('gives each run the change once', async ({ tempDir }) => {
    await writeMainChange({ dir: tempDir, runIds: ['run-a', 'run-b'], change });

    await expect(takeMainChanges({ dir: tempDir, runId: 'run-a' })).resolves.toEqual([change]);
    await expect(takeMainChanges({ dir: tempDir, runId: 'run-a' })).resolves.toEqual([]);
    await expect(takeMainChanges({ dir: tempDir, runId: 'run-b' })).resolves.toEqual([change]);
  });

  it('keeps changes in the order they merged', async ({ tempDir }) => {
    const second = { ...change, title: 'Drop old', files: ['b.ts'] };
    await writeMainChange({ dir: tempDir, runIds: ['run-a'], change });
    await writeMainChange({ dir: tempDir, runIds: ['run-a'], change: second });

    await expect(takeMainChanges({ dir: tempDir, runId: 'run-a' })).resolves.toEqual([
      change,
      second,
    ]);
  });

  it('gives nothing to a run with no changes', async ({ tempDir }) => {
    await expect(takeMainChanges({ dir: tempDir, runId: 'run-z' })).resolves.toEqual([]);
  });

  it('skips a torn line and leaves nothing behind', async ({ tempDir }) => {
    await writeFile(
      join(tempDir, 'run-a.main-changes.jsonl'),
      `${JSON.stringify(change)}\n{"pr": "https://git`,
    );

    await expect(takeMainChanges({ dir: tempDir, runId: 'run-a' })).resolves.toEqual([change]);
    await expect(readdir(tempDir)).resolves.toEqual([]);
  });
});
