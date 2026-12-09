import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { keepSession } from './keep-session.ts';

const repo = '/home/me/my.app';
const worktree = '/home/me/my.app/.sandcastle/worktrees/sandwright-fix-login';

describe('keepSession', () => {
  it('copies the session Sandcastle captured for the repo to where claude resumes it from the worktree', async ({
    tempDir,
  }) => {
    const captured = join(tempDir, '.claude', 'projects', '-home-me-my-app');
    await mkdir(captured, { recursive: true });
    await writeFile(join(captured, 'abc-123.jsonl'), '{"type":"user"}\n');

    await keepSession({ sessionId: 'abc-123', repo, worktree, home: tempDir });

    const kept = join(
      tempDir,
      '.claude',
      'projects',
      '-home-me-my-app--sandcastle-worktrees-sandwright-fix-login',
      'abc-123.jsonl',
    );
    expect(await readFile(kept, 'utf8')).toBe('{"type":"user"}\n');
  });

  it('does nothing when Sandcastle captured no session', async ({ tempDir }) => {
    await expect(
      keepSession({ sessionId: 'missing', repo, worktree, home: tempDir }),
    ).resolves.toBeUndefined();
  });
});
