import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { claudeCode } from '#/agents';
import type { Job } from '#/shared';
import { fakeSandbox, it } from '#/test-support';
import { createUpdater } from './updater.ts';

const jobIn = async (dir: string) => {
  const brief = join(dir, 'brief.md');
  await writeFile(brief, 'Do the thing');
  return {
    name: 'u',
    brief,
    branch: 'sandwright/u-s1',
    model: 'claude-opus-5-5',
    maxIterations: 3,
    logPath: join(dir, 'u.log'),
    skillsDir: null,
    claudeHome: '/c',
    checks: [],
    promptArgs: {},
    issue: null,
    pull: null,
  } as unknown as Job;
};

const MERGE = "git merge --no-edit 'origin/main'";

describe('createUpdater', () => {
  it('merges the base in a fresh sandbox on the run branch, then tears it down', async ({
    tempDir,
  }) => {
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
    });
    const job = await jobIn(tempDir);

    await createUpdater({ sandbox, agent: claudeCode, secrets: {} })(
      { job, base: 'origin/main' },
      new AbortController().signal,
    );

    expect(sandbox.create).toHaveBeenCalledWith({ job, secrets: {} });
    expect(session.exec).toHaveBeenCalledWith(MERGE);
    expect(session.run).not.toHaveBeenCalled();
    expect(session.close).toHaveBeenCalledOnce();
  });

  it('gives the agent one pass, in the same sandbox, when the merge conflicts', async ({
    tempDir,
  }) => {
    const answers = new Map([[MERGE, [1, 0]]]);
    const { sandbox, session } = fakeSandbox({
      commands: {
        'git rev-parse HEAD': { stdout: 'abc\n' },
        'git diff --name-only --diff-filter=U': { stdout: 'a.ts\n' },
      },
    });
    session.exec.mockImplementation(async (command) => {
      const exitCode = answers.get(command)?.shift() ?? 0;
      const stdout = command === 'git diff --name-only --diff-filter=U' ? 'a.ts\n' : 'abc\n';
      return { exitCode, stdout, stderr: '' };
    });
    const job = await jobIn(tempDir);

    await createUpdater({ sandbox, agent: claudeCode, secrets: {} })(
      { job, base: 'origin/main' },
      new AbortController().signal,
    );

    expect(session.run).toHaveBeenCalledOnce();
    expect(session.run.mock.calls[0]?.[0]).toMatchObject({ agent: claudeCode, maxIterations: 3 });
    expect(session.close).toHaveBeenCalledOnce();
  });
});
