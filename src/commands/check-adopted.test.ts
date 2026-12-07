import { ExecError } from '#/exec';
import { trackRun } from '#/run-state';
import { triageRuns, type Job, type Outcome, type RunContext } from '#/shared';
import { runRecord } from '#/test-support';
import { checkAdopted } from './check-adopted.ts';

const BRANCH = 'sandwright/670-sort-s1';
const PULL = { number: 686, url: 'https://github.com/me/app/pull/686', branch: BRANCH };
const job = (pull: Job['pull']) => ({ branch: BRANCH, pull }) as Job;
const context = {} as RunContext;

// Host git whose merge-tree conflicts in the files given, or merges cleanly with none.
const gitWith = (conflicts: readonly string[]) =>
  vi.fn(async (args: readonly string[]) => {
    if (args[0] === 'merge-tree' && conflicts.length > 0) {
      throw new ExecError({
        message: 'conflict',
        stdout: ['abc', ...conflicts, ''].join('\n'),
        exitCode: 1,
      });
    }
    return args[0] === 'rev-list' ? '0\n' : '';
  });

const runnerWith = (outcome: Outcome) => vi.fn(async () => outcome);

describe('checkAdopted', () => {
  it('fails an adopted run whose branch still conflicts, so it needs attention', async () => {
    const runner = checkAdopted({
      runner: runnerWith({ commits: 0, completed: true }),
      git: gitWith(['src/sort.ts']),
    });

    await expect(runner(job(PULL), context)).rejects.toThrow(
      'PR still conflicts with main: src/sort.ts',
    );
  });

  it('records that run as needing attention with the reason, not as done', async () => {
    const runner = checkAdopted({
      runner: runnerWith({ commits: 0, completed: true }),
      git: gitWith(['src/sort.ts']),
    });

    const { record } = await trackRun(
      {
        record: runRecord({ status: 'queued' }),
        save: async () => {},
        signal: new AbortController().signal,
      },
      (trackers) => runner(job(PULL), { ...context, ...trackers }),
    );

    expect(record).toMatchObject({
      status: 'failed',
      error: 'PR still conflicts with main: src/sort.ts',
    });
    expect(triageRuns({ runs: [record] }).get(record.id)?.attention).toBe(true);
  });

  it('keeps an adopted run that now merges cleanly done', async () => {
    const outcome = { commits: 1, completed: true };
    const runner = checkAdopted({ runner: runnerWith(outcome), git: gitWith([]) });

    await expect(runner(job(PULL), context)).resolves.toBe(outcome);
  });

  it('leaves runs on a fresh branch, and runs that ended short, as they are', async () => {
    const git = gitWith(['src/sort.ts']);
    const done = { commits: 1, completed: true };
    const short = { commits: 0, completed: false };

    await expect(checkAdopted({ runner: runnerWith(done), git })(job(null), context)).resolves.toBe(
      done,
    );
    await expect(
      checkAdopted({ runner: runnerWith(short), git })(job(PULL), context),
    ).resolves.toBe(short);
    expect(git).not.toHaveBeenCalled();
  });
});
