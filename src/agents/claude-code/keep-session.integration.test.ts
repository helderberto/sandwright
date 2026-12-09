import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { keepSession } from './keep-session.ts';

const worktree = '/home/me/my.app/.sandcastle/worktrees/sandwright-fix-login';
const folder = '-home-me-my-app--sandcastle-worktrees-sandwright-fix-login';

describe('keepSession', () => {
  it("copies the session from the sandbox's private home to the host's, under the worktree", async ({
    tempDir,
  }) => {
    const from = join(tempDir, 'private');
    const to = join(tempDir, 'host');
    const captured = join(from, '.claude', 'projects', folder);
    await mkdir(captured, { recursive: true });
    await writeFile(join(captured, 'abc-123.jsonl'), '{"type":"user"}\n');

    await keepSession({ sessionId: 'abc-123', worktree, from, to });

    expect(await readFile(join(to, '.claude', 'projects', folder, 'abc-123.jsonl'), 'utf8')).toBe(
      '{"type":"user"}\n',
    );
  });

  it('does nothing when the agent left no session', async ({ tempDir }) => {
    await expect(
      keepSession({ sessionId: 'missing', worktree, from: tempDir, to: tempDir }),
    ).resolves.toBeUndefined();
  });
});
