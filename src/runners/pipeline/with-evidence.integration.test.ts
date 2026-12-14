import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { worktreeOf, type Job, type Outcome } from '#/shared';
import { evidenceDirOf } from '#/run-state';
import { it } from '#/test-support';
import { withEvidence } from './with-evidence.ts';

const evidence = { command: 'pnpm evidence', widths: [360], themes: ['light'] } as const;

describe('withEvidence', () => {
  const done: Outcome = { commits: 1, completed: true };

  const run = async ({
    tempDir,
    outcome = done,
    withCommand = true,
    exitCode = 0,
  }: {
    tempDir: string;
    outcome?: Outcome;
    withCommand?: boolean;
    exitCode?: number;
  }) => {
    const job: Pick<Job, 'evidence' | 'repo' | 'branch' | 'logPath'> = {
      ...(withCommand ? { evidence } : {}),
      repo: tempDir,
      branch: 'b',
      logPath: join(tempDir, 'run.log'),
    };
    const commands: string[] = [];
    const result = await withEvidence({
      job,
      outcome,
      signal: new AbortController().signal,
      secrets: {},
      session: {
        exec: async (command) => {
          commands.push(command);
          const dir = /SANDWRIGHT_EVIDENCE_DIR='([^']+)'/.exec(command)?.[1] ?? '';
          const folder = join(worktreeOf(job), dir);
          await mkdir(folder, { recursive: true });
          await writeFile(join(folder, 'home.png'), 'png');
          return { exitCode, stdout: '', stderr: '' };
        },
      },
    });
    const log = await readFile(job.logPath, 'utf8').catch(() => '');
    return { result, commands, log };
  };

  it('adds the images to an outcome whose checks passed', async ({ tempDir }) => {
    const { result } = await run({ tempDir });

    expect(result.evidence).toEqual([{ name: 'light-360-home.png' }]);
    expect(
      await readFile(join(evidenceDirOf(join(tempDir, 'run.log')), 'light-360-home.png'), 'utf8'),
    ).toBe('png');
  });

  it('does nothing for a project with no evidence command', async ({ tempDir }) => {
    const { result, commands } = await run({ tempDir, withCommand: false });

    expect(result).toEqual(done);
    expect(commands).toEqual([]);
  });

  it('does nothing for a run that did not finish, or made no commits', async ({ tempDir }) => {
    const unfinished = { commits: 1, completed: false };
    const empty = { commits: 0, completed: true };

    expect((await run({ tempDir, outcome: unfinished })).result).toEqual(unfinished);
    expect((await run({ tempDir, outcome: empty })).result).toEqual(empty);
  });

  it('leaves the outcome as it was when the command fails', async ({ tempDir }) => {
    const { result, log } = await run({ tempDir, exitCode: 1 });

    expect(result).toEqual(done);
    expect(log).toContain('evidence failed');
  });
});
