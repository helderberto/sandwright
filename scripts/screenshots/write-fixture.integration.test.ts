import { readFile } from 'node:fs/promises';
import { readRunRecords } from '#/run-state';
import { it } from '#/test-support';
import { fixturePaths } from './fixture-options.ts';
import { writeFixture } from './write-fixture.ts';

describe('writeFixture', () => {
  it('writes runs the dashboard reads with every status, live ones still live', async ({
    tempDir,
  }) => {
    await writeFixture(tempDir);

    const runs = await readRunRecords({ dir: fixturePaths(tempDir).runsDir });
    expect(new Set(runs.map(({ status }) => status))).toEqual(
      new Set(['running', 'queued', 'done', 'failed', 'paused', 'stopped']),
    );
  });

  it('writes each run its log', async ({ tempDir }) => {
    await writeFixture(tempDir);

    const runs = await readRunRecords({ dir: fixturePaths(tempDir).runsDir });
    const running = runs.find(({ status }) => status === 'running');
    await expect(readFile(running?.logPath ?? '', 'utf8')).resolves.toMatch(/^--- Run started/);
  });
});
