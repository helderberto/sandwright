import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { it } from '#/test-support';

const cli = fileURLToPath(new URL('../cli.ts', import.meta.url));

const stdin = JSON.stringify({
  session_id: 'abc',
  transcript_path: '/home/me/.claude/projects/x.jsonl',
  rate_limits: { five_hour: { used_percentage: 62, resets_at: 1796666400 } },
});

const statusline = ({ home, args }: { home: string; args: readonly string[] }) =>
  spawnSync(process.execPath, [cli, 'statusline', ...args], {
    input: stdin,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: home, NODE_OPTIONS: '' },
  });

describe('sandwright statusline', () => {
  it('records only the plan usage in the state folder and prints it', async ({ tempDir }) => {
    const result = statusline({ home: tempDir, args: [] });

    expect(result).toMatchObject({ status: 0, stdout: '5h 62%\n' });
    const saved = await readFile(
      join(tempDir, '.local', 'state', 'sandwright', 'usage.json'),
      'utf8',
    );
    expect(JSON.parse(saved)).toEqual({
      recordedAt: expect.any(String),
      fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T18:00:00.000Z' },
      sevenDay: null,
    });
    expect(saved).not.toContain('abc');
  });

  it('prints what the --then command prints from the same stdin', ({ tempDir }) => {
    const result = statusline({ home: tempDir, args: ['--then', 'grep -o session_id'] });

    expect(result).toMatchObject({ status: 0, stdout: 'session_id\n' });
  });
});
