import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { evidenceDirOf } from './evidence-paths.ts';
import { keepEvidence } from './keep-evidence.ts';

describe('keepEvidence', () => {
  it('copies the images next to the run log and names them', async ({ tempDir }) => {
    const shot = join(tempDir, 'worktree-home.png');
    await writeFile(shot, 'png-bytes');
    const logPath = join(tempDir, 'logs', 'run-1.log');

    const kept = await keepEvidence({
      logPath,
      images: [{ name: 'light-360-home.png', path: shot }],
    });

    expect(kept).toEqual([{ name: 'light-360-home.png' }]);
    expect(await readFile(join(evidenceDirOf(logPath), 'light-360-home.png'), 'utf8')).toBe(
      'png-bytes',
    );
  });

  it('leaves out an image it cannot copy', async ({ tempDir }) => {
    const shot = join(tempDir, 'a.png');
    await writeFile(shot, 'x');

    const kept = await keepEvidence({
      logPath: join(tempDir, 'logs', 'run-1.log'),
      images: [
        { name: 'a.png', path: shot },
        { name: 'b.png', path: join(tempDir, 'missing.png') },
      ],
    });

    expect(kept).toEqual([{ name: 'a.png' }]);
  });

  it('keeps a name that would leave the folder out', async ({ tempDir }) => {
    await mkdir(tempDir, { recursive: true });
    const shot = join(tempDir, 'a.png');
    await writeFile(shot, 'x');

    expect(
      await keepEvidence({
        logPath: join(tempDir, 'run-1.log'),
        images: [{ name: '../escape.png', path: shot }],
      }),
    ).toEqual([]);
  });
});
