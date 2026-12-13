import { dropHandoffNote } from './drop-handoff-note.ts';

const BRANCH = 'sandwright/x-20261207-1814';
const NOTE = '.sandwright/handoff.md';

const calls = (git: ReturnType<typeof vi.fn>) =>
  git.mock.calls.map(([args]) => (args as readonly string[]).join(' '));

describe('dropHandoffNote', () => {
  it('does nothing for a branch without the note', async () => {
    const git = vi.fn(async () => '');

    await dropHandoffNote({ git, branch: BRANCH, then: 'push it yourself' });

    expect(calls(git)).toEqual([`ls-tree -r --name-only ${BRANCH} -- ${NOTE}`]);
  });

  it('drops the note in its own commit on the branch, in a throwaway worktree', async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'ls-tree') {
        return `${NOTE}\n`;
      }
      if (args.includes('--verify')) {
        return 'old111\n';
      }
      return args.includes('rev-parse') ? 'new222\n' : '';
    });

    await dropHandoffNote({ git, branch: BRANCH, then: 'push it yourself' });

    const [probe, ...steps] = calls(git);
    expect(probe).toBe(`ls-tree -r --name-only ${BRANCH} -- ${NOTE}`);
    const dir = /^worktree add --detach (\S+) /.exec(steps[1] ?? '')?.[1] ?? '';
    expect(dir).not.toBe('');
    expect(steps).toEqual([
      `rev-parse --verify refs/heads/${BRANCH}^{commit}`,
      `worktree add --detach ${dir} old111`,
      `-C ${dir} rm -q -f -- ${NOTE}`,
      `-C ${dir} commit -q --no-verify -m chore: drop the handoff note`,
      `-C ${dir} rev-parse HEAD`,
      `update-ref refs/heads/${BRANCH} new222 old111`,
      `worktree remove --force ${dir}`,
    ]);
  });

  it('holds the branch, naming the note, when dropping fails', async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'ls-tree') {
        return `${NOTE}\n`;
      }
      if (args.includes('commit')) {
        throw new Error('nothing to commit');
      }
      return '';
    });

    await expect(
      dropHandoffNote({ git, branch: BRANCH, then: 'push it yourself' }),
    ).rejects.toThrow(
      `it carries ${NOTE} and dropping it failed: review the branch, then push it yourself`,
    );
    expect(calls(git).at(-1)).toMatch(/^worktree remove --force /);
  });
});
