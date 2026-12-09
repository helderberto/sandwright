import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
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
    await writeFile(join(captured, 'abc-12345.jsonl'), '{"type":"user"}\n');

    await keepSession({ sessionId: 'abc-12345', worktree, from, to });

    expect(await readFile(join(to, '.claude', 'projects', folder, 'abc-12345.jsonl'), 'utf8')).toBe(
      '{"type":"user"}\n',
    );
  });

  it('does nothing when the agent left no session', async ({ tempDir }) => {
    await expect(
      keepSession({ sessionId: 'missing-1', worktree, from: tempDir, to: tempDir }),
    ).resolves.toBeUndefined();
  });

  it('refuses a session file that is a symlink', async ({ tempDir }) => {
    const from = join(tempDir, 'private');
    const to = join(tempDir, 'host');
    const captured = join(from, '.claude', 'projects', folder);
    await mkdir(captured, { recursive: true });
    await writeFile(join(tempDir, 'secret'), 'token');
    await symlink(join(tempDir, 'secret'), join(captured, 'abc-12345.jsonl'));

    await expect(keepSession({ sessionId: 'abc-12345', worktree, from, to })).rejects.toThrow(
      /regular file/,
    );
  });

  it('refuses a project folder that is a symlink out of the private home', async ({ tempDir }) => {
    const from = join(tempDir, 'private');
    const to = join(tempDir, 'host');
    const outside = join(tempDir, 'outside');
    await mkdir(join(from, '.claude', 'projects'), { recursive: true });
    await mkdir(outside);
    await writeFile(join(outside, 'abc-12345.jsonl'), 'token');
    await symlink(outside, join(from, '.claude', 'projects', folder));

    await expect(keepSession({ sessionId: 'abc-12345', worktree, from, to })).rejects.toThrow(
      /outside/,
    );
  });

  it('refuses an id that climbs out of the session folder', async ({ tempDir }) => {
    await expect(
      keepSession({ sessionId: '../../../x', worktree, from: tempDir, to: tempDir }),
    ).rejects.toThrow(/not a session id/);
  });
});
