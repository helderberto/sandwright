import { mergeIntoHead } from './merge-into-head.ts';

const BRANCH = 'sandwright/readme-20261206-0930';

// A host git that answers from a table, and records every call.
const fakeGit = (answers: Readonly<Record<string, string | Error>>) => {
  const git = vi.fn(async (args: readonly string[]) => {
    const answer = answers[args[0] ?? ''] ?? '';
    if (answer instanceof Error) {
      throw answer;
    }
    return answer;
  });
  const calls = () => git.mock.calls.map(([args]) => args.join(' '));
  return { git, calls };
};

describe('mergeIntoHead', () => {
  it('merges the branch into the checked-out branch, with a merge commit', async () => {
    const { git, calls } = fakeGit({ 'symbolic-ref': 'main\n' });

    await expect(mergeIntoHead({ git, run: { branch: BRANCH, secrets: [] } })).resolves.toBe(
      'merged into main',
    );
    expect(calls()).toContain(`merge --no-ff --no-edit -m Merge ${BRANCH} (sandwright) ${BRANCH}`);
  });

  it('refuses a repo with no branch checked out', async () => {
    const { git, calls } = fakeGit({ 'symbolic-ref': new Error('not a symbolic ref') });

    await expect(mergeIntoHead({ git, run: { branch: BRANCH, secrets: [] } })).rejects.toThrow(
      'the repo has no branch checked out: merge it yourself',
    );
    expect(calls().some((call) => call.startsWith('merge'))).toBe(false);
  });

  it("refuses to merge into another run's branch", async () => {
    const { git } = fakeGit({ 'symbolic-ref': 'sandwright/other-20261206-0930\n' });

    await expect(mergeIntoHead({ git, run: { branch: BRANCH, secrets: [] } })).rejects.toThrow(
      'the repo has sandwright/other-20261206-0930 checked out: switch to your branch, then merge it yourself',
    );
  });

  it('never merges a branch that changes CI', async () => {
    const { git, calls } = fakeGit({
      'symbolic-ref': 'main\n',
      diff: '.github/workflows/ci.yml\n',
    });

    await expect(mergeIntoHead({ git, run: { branch: BRANCH, secrets: [] } })).rejects.toThrow(
      'it changes .github/workflows/ci.yml: review the branch, then merge it yourself',
    );
    expect(calls().some((call) => call.startsWith('merge'))).toBe(false);
  });

  it('aborts a merge that conflicts, leaving the repo as it was', async () => {
    const { git, calls } = fakeGit({
      'symbolic-ref': 'main\n',
      merge: new Error('git merge failed: CONFLICT (content): Merge conflict in README.md'),
    });

    await expect(mergeIntoHead({ git, run: { branch: BRANCH, secrets: [] } })).rejects.toThrow(
      "it doesn't merge cleanly into main: git merge failed: CONFLICT (content): Merge conflict in README.md",
    );
    expect(calls().at(-1)).toBe('merge --abort');
  });
});
