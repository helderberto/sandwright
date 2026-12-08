import { catchUpWithMain } from './catch-up-with-main.ts';

const MERGE = "git merge --no-edit 'origin/main'";
const HEAD = 'git rev-parse HEAD';

interface Answer {
  exitCode: number;
  output: string;
}

const ok = { exitCode: 0, output: '' };

// Answers a command's nth call with its nth answer, so HEAD can move after the merge.
const sessionOf = (answers: Readonly<Record<string, readonly Answer[]>>) => {
  const exec = vi.fn(async (command: string): Promise<Answer> => {
    const nth = exec.mock.calls.filter(([called]) => called === command).length - 1;
    return answers[command]?.[nth] ?? ok;
  });
  return { exec };
};

const run = { base: 'origin/main', checks: ['npm test'] };
const moved = {
  [HEAD]: [
    { exitCode: 0, output: 'aaa\n' },
    { exitCode: 0, output: 'bbb\n' },
  ],
};

describe('catchUpWithMain', () => {
  it('merges main in, then runs the checks', async () => {
    const session = sessionOf(moved);

    await catchUpWithMain({ session, run });

    expect(session.exec.mock.calls.map(([command]) => command)).toEqual([
      HEAD,
      MERGE,
      HEAD,
      'npm test',
    ]);
  });

  it('runs no checks when the branch already has main', async () => {
    const session = sessionOf({
      [HEAD]: [
        { exitCode: 0, output: 'aaa\n' },
        { exitCode: 0, output: 'aaa\n' },
      ],
    });

    await catchUpWithMain({ session, run });

    expect(session.exec).not.toHaveBeenCalledWith('npm test');
  });

  it('aborts a merge that fails, and leaves the branch as it was', async () => {
    const session = sessionOf({ ...moved, [MERGE]: [{ exitCode: 1, output: 'CONFLICT' }] });

    await catchUpWithMain({ session, run });

    expect(session.exec).toHaveBeenLastCalledWith('git merge --abort');
    expect(session.exec).not.toHaveBeenCalledWith('npm test');
  });

  it('undoes the merge when a check fails on it', async () => {
    const session = sessionOf({ ...moved, 'npm test': [{ exitCode: 1, output: 'fail' }] });

    await catchUpWithMain({ session, run });

    expect(session.exec).toHaveBeenLastCalledWith("git reset --hard 'aaa'");
  });
});
