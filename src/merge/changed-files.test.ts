import { changedFiles } from './changed-files.ts';

describe('changedFiles', () => {
  it("lists the files the branch changed against the default branch's tip", async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      const key = args.join(' ');
      const answers: Readonly<Record<string, string>> = {
        'symbolic-ref -q refs/remotes/origin/HEAD': 'refs/remotes/origin/main\n',
        'fetch origin +refs/heads/main:refs/remotes/origin/main': '',
        'diff --name-only refs/remotes/origin/main...sandwright/1-a':
          'src/a.ts\nmigrations/1.sql\n',
      };
      const answer = answers[key];
      if (answer === undefined) {
        throw new Error(`${key} failed`);
      }
      return answer;
    });

    await expect(changedFiles({ git, branch: 'sandwright/1-a' })).resolves.toEqual([
      'src/a.ts',
      'migrations/1.sql',
    ]);
  });
});
