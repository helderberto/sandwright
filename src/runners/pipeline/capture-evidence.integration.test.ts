import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { captureEvidence } from './capture-evidence.ts';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

describe('captureEvidence', () => {
  const evidence = {
    command: 'pnpm evidence',
    widths: [360, 1280],
    themes: ['light', 'dark'],
  } as const;

  // A fake sandbox: the command writes one image into the folder it was told.
  const writing =
    ({
      worktree,
      bytes = PNG,
      exitCode = 0,
    }: {
      worktree: string;
      bytes?: Buffer;
      exitCode?: number;
    }) =>
    async (command: string) => {
      const dir = /SANDWRIGHT_EVIDENCE_DIR='([^']+)'/.exec(command)?.[1] ?? '';
      await mkdir(join(worktree, dir), { recursive: true });
      await writeFile(join(worktree, dir, 'home.png'), bytes);
      await writeFile(join(worktree, dir, 'notes.txt'), 'not an image');
      return { exitCode, stdout: '', stderr: '' };
    };

  it('runs the command for each theme and width, with each in its env', async ({ tempDir }) => {
    const commands: string[] = [];
    const exec = writing({ worktree: tempDir });

    const images = await captureEvidence({
      evidence,
      worktree: tempDir,
      secrets: [],
      exec: (command) => {
        commands.push(command);
        return exec(command);
      },
      log: async () => {},
    });

    expect(commands).toHaveLength(4);
    expect(commands[0]).toContain('SANDWRIGHT_EVIDENCE_WIDTH=360');
    expect(commands[0]).toContain('SANDWRIGHT_EVIDENCE_THEME=light');
    expect(commands[0]).toContain("sh -c 'pnpm evidence'");
    expect(images.map(({ name }) => name)).toEqual([
      'light-360-home.png',
      'light-1280-home.png',
      'dark-360-home.png',
      'dark-1280-home.png',
    ]);
  });

  it('warns and goes on when the command fails, dropping that run of images', async ({
    tempDir,
  }) => {
    const lines: string[] = [];

    const images = await captureEvidence({
      evidence,
      worktree: tempDir,
      secrets: [],
      exec: writing({ worktree: tempDir, exitCode: 1 }),
      log: async (text) => {
        lines.push(text);
      },
    });

    expect(images).toEqual([]);
    expect(lines.join('')).toContain('evidence failed');
  });

  it('refuses an image whose bytes look like a secret, and says so', async ({ tempDir }) => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const lines: string[] = [];

    const images = await captureEvidence({
      evidence: { ...evidence, widths: [360], themes: ['light'] },
      worktree: tempDir,
      secrets: [],
      exec: writing({ worktree: tempDir, bytes: Buffer.concat([PNG, Buffer.from(`\n${token}`)]) }),
      log: async (text) => {
        lines.push(text);
      },
    });

    expect(images).toEqual([]);
    expect(lines.join('')).toContain('looks like a secret');
  });

  it("refuses an image holding one of the run's own secret values", async ({ tempDir }) => {
    const images = await captureEvidence({
      evidence: { ...evidence, widths: [360], themes: ['light'] },
      worktree: tempDir,
      secrets: ['hunter2-hunter2'],
      exec: writing({
        worktree: tempDir,
        bytes: Buffer.concat([PNG, Buffer.from('\nhunter2-hunter2')]),
      }),
      log: async () => {},
    });

    expect(images).toEqual([]);
  });
});
