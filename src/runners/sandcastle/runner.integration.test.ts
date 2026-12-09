import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { claudeCode } from '#/agents';
import type { Job, RunContext } from '#/shared';
import { fakeSandbox, it } from '#/test-support';
import { COMPLETE_SIGNAL } from './parse-blocked.ts';
import { createRunner } from './runner.ts';
import { trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const jobIn = async (dir: string) => {
  const brief = join(dir, 'brief.md');
  await writeFile(brief, 'Do the thing');
  return {
    name: 'r',
    brief,
    branch: 'sandwright/r-s1',
    model: 'claude-opus-5-5',
    maxIterations: 3,
    logPath: join(dir, 'r.log'),
    skillsDir: null,
    claudeHome: '/c',
    checks: [],
    promptArgs: {},
    issue: null,
    pull: null,
    review: false,
    failFirst: null,
  } as unknown as Job;
};

const context = (): RunContext => ({
  signal: new AbortController().signal,
  trackPass,
  trackPassEnd,
  trackCheck: async () => {},
  trackReview,
  trackActivity: () => {},
});

describe('createRunner', () => {
  it("runs the agent's pass in one sandbox for the job and tears it down", async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
      passes: [{ iterations: [{}], commits: [{}], completionSignal: COMPLETE_SIGNAL, stdout: '' }],
    });
    const job = await jobIn(tempDir);

    await createRunner({ sandbox, agent: claudeCode, secrets: { K: 'v' } })(job, context());

    expect(sandbox.create).toHaveBeenCalledOnce();
    expect(sandbox.create).toHaveBeenCalledWith({ job, secrets: { K: 'v' } });
    expect(session.run).toHaveBeenCalledOnce();
    expect(session.run.mock.calls[0]?.[0]).toMatchObject({
      agent: claudeCode,
      maxIterations: 3,
      completionSignal: expect.arrayContaining([COMPLETE_SIGNAL]),
    });
    expect(session.close).toHaveBeenCalledOnce();
  });

  it('tears the sandbox down when the agent fails', async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
    });
    session.run.mockRejectedValue(new Error('agent crashed'));

    await expect(
      createRunner({ sandbox, agent: claudeCode, secrets: {} })(await jobIn(tempDir), context()),
    ).rejects.toThrow('agent crashed');
    expect(session.close).toHaveBeenCalledOnce();
  });
});
