import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { publishRun } from './publish-run.ts';

const NOTE = '.sandwright/handoff.md';

const publish = (git: Exec, gh: Exec) =>
  publishRun({
    tools: { gh, git },
    run: {
      branch: 'sandwright/411-note-s1',
      issue: { number: 411, title: 'Note' },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      pullRequest: DEFAULT_SETTINGS.pullRequest,
      draft: false,
      reviews: [],
    },
  });

const subcommands = (git: ReturnType<typeof vi.fn>) =>
  git.mock.calls.map(([args]) => (args as readonly string[]).slice(0, 2).join(' '));

describe('publishRun, a branch that carries the handoff note', () => {
  it('drops the note in its own commit before it pushes', async () => {
    const git = vi.fn(async (args: readonly string[]) =>
      args[0] === 'ls-tree' ? `${NOTE}\n` : '',
    );

    await publish(
      git,
      vi.fn(async () => 'https://github.com/me/app/pull/9'),
    );

    const steps = subcommands(git);
    expect(steps.indexOf('update-ref refs/heads/sandwright/411-note-s1')).toBeGreaterThan(-1);
    expect(steps.indexOf('update-ref refs/heads/sandwright/411-note-s1')).toBeLessThan(
      steps.indexOf('push origin'),
    );
  });

  it('holds the branch, naming the note, when dropping it fails', async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'ls-tree') {
        return `${NOTE}\n`;
      }
      if (args[0] === 'worktree' && args[1] === 'add') {
        throw new Error('fatal: cannot add');
      }
      return '';
    });
    const gh = vi.fn(async () => '');

    await expect(publish(git, gh)).rejects.toThrow(
      `it carries ${NOTE} and dropping it failed: review the branch, then push it yourself`,
    );
    expect(subcommands(git)).not.toContain('push origin');
    expect(gh).not.toHaveBeenCalled();
  });
});
