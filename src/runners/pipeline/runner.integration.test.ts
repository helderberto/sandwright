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

const noGates = (tempDir: string) => ({
  checkSlots: { dir: join(tempDir, 'slots'), max: 1, intervalMs: 5 },
  load: { maxLoad: 8, read: () => 0, intervalMs: 5 },
});

const context = (): RunContext => ({
  signal: new AbortController().signal,
  trackPass,
  trackPassEnd,
  trackCheck: async () => {},
  trackWait: async () => {},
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

    await createRunner({
      sandbox,
      agent: claudeCode,
      secrets: { K: 'v' },
      gates: noGates(tempDir),
    })(job, context());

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

  it('holds the agent while the load is above the cap, and says why', async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
      passes: [{ iterations: [{}], commits: [{}], completionSignal: COMPLETE_SIGNAL, stdout: '' }],
    });
    const read = vi.fn<() => number>().mockReturnValueOnce(20).mockReturnValue(1);
    const trackWait = vi.fn(async () => {});
    const gates = { ...noGates(tempDir), load: { maxLoad: 8, read, intervalMs: 5 } };

    await createRunner({ sandbox, agent: claudeCode, secrets: {}, gates })(await jobIn(tempDir), {
      ...context(),
      trackWait,
    });

    expect(trackWait).toHaveBeenCalledWith('Waiting for the load to drop: 20.0, above 8');
    expect(session.run).toHaveBeenCalledOnce();
  });

  it('tears the sandbox down when the agent fails', async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
    });
    session.run.mockRejectedValue(new Error('agent crashed'));

    await expect(
      createRunner({ sandbox, agent: claudeCode, secrets: {}, gates: noGates(tempDir) })(
        await jobIn(tempDir),
        context(),
      ),
    ).rejects.toThrow('agent crashed');
    expect(session.close).toHaveBeenCalledOnce();
  });

  it('runs the pass after a failed check on the next agent and model', async ({ tempDir }) => {
    const done = { iterations: [{}], commits: [{}], completionSignal: COMPLETE_SIGNAL, stdout: '' };
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
      passes: [done, done],
    });
    const failing = vi.fn(async () => ({ exitCode: 1, stdout: 'FAIL', stderr: '' }));
    const passing = vi.fn(async () => ({ exitCode: 0, stdout: 'ok', stderr: '' }));
    const exec = session.exec.getMockImplementation();
    session.exec.mockImplementation(async (command, options) => {
      if (command === 'npm test') {
        return session.run.mock.calls.length < 2 ? failing() : passing();
      }
      return exec?.(command, options) ?? { exitCode: 0, stdout: '', stderr: '' };
    });
    const job = {
      ...(await jobIn(tempDir)),
      agent: 'claude-code',
      model: 'small',
      checks: ['npm test'],
      escalate: [{ agent: 'claude-code', model: 'big' }],
    } as Job;

    await createRunner({ sandbox, agent: claudeCode, secrets: {}, gates: noGates(tempDir) })(
      job,
      context(),
    );

    expect(session.run.mock.calls.map(([request]) => request.model)).toEqual(['small', 'big']);
  });
});
