import type { MainMoved } from './types.ts';
import { updateWithMain } from './update-with-main.ts';

const MERGE = "git merge --no-edit 'origin/main'";
const CONFLICTS = 'git diff --name-only --diff-filter=U';

interface Answer {
  exitCode: number;
  output: string;
}

const ok = { exitCode: 0, output: '' };

// Answers a command's nth call with its nth answer, so the second try can answer differently.
const sessionOf = (answers: Readonly<Record<string, readonly Answer[]>>) => {
  const exec = vi.fn(async (command: string): Promise<Answer> => {
    const nth = exec.mock.calls.filter(([called]) => called === command).length - 1;
    return answers[command]?.[nth] ?? ok;
  });
  const fix = vi.fn<(failure: MainMoved) => Promise<void>>(async () => {});
  return { exec, fix };
};

const run = { base: 'origin/main', checks: ['npm test'] };

describe('updateWithMain', () => {
  it('merges main in and runs the checks, with no agent pass when both pass', async () => {
    const session = sessionOf({});

    await updateWithMain({ session, run });

    expect(session.exec.mock.calls.map(([command]) => command)).toEqual([MERGE, 'npm test']);
    expect(session.fix).not.toHaveBeenCalled();
  });

  it('gives a conflict one agent pass, naming the files, and passes once it is resolved', async () => {
    const session = sessionOf({
      [MERGE]: [{ exitCode: 1, output: 'CONFLICT' }, ok],
      [CONFLICTS]: [{ exitCode: 0, output: 'src/a.ts\nsrc/b.ts\n' }],
    });

    await updateWithMain({ session, run });

    expect(session.fix).toHaveBeenCalledOnce();
    expect(session.fix).toHaveBeenCalledWith({ conflicts: ['src/a.ts', 'src/b.ts'] });
    expect(session.exec).toHaveBeenCalledWith('git merge --abort');
  });

  it('throws the reason when the conflict is still there after its one pass', async () => {
    const conflict = { exitCode: 1, output: 'CONFLICT' };
    const files = { exitCode: 0, output: 'src/a.ts\n' };
    const session = sessionOf({ [MERGE]: [conflict, conflict], [CONFLICTS]: [files, files] });

    await expect(updateWithMain({ session, run })).rejects.toThrow(
      'origin/main moved, and the branch conflicts with it in src/a.ts',
    );
    expect(session.fix).toHaveBeenCalledOnce();
  });

  it('gives a check that fails after the merge one pass, then throws when it still fails', async () => {
    const failed = { exitCode: 1, output: '1 failed' };
    const session = sessionOf({ 'npm test': [failed, failed] });

    await expect(updateWithMain({ session, run })).rejects.toThrow(
      'origin/main moved, and `npm test` fails once it is merged in',
    );
    expect(session.fix).toHaveBeenCalledWith({
      command: 'npm test',
      exitCode: 1,
      output: '1 failed',
    });
  });

  it('counts a merge that fails without conflicts as a failed command', async () => {
    const refused = { exitCode: 128, output: 'fatal: refusing' };
    const session = sessionOf({ [MERGE]: [refused, ok] });

    await updateWithMain({ session, run });

    expect(session.fix).toHaveBeenCalledWith({
      command: MERGE,
      exitCode: 128,
      output: 'fatal: refusing',
    });
  });
});
