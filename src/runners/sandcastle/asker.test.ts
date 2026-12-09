import { claudeCode } from '#/agents';
import type { Job } from '#/shared';
import { fakeSandbox } from '#/test-support';
import { createAsker } from './asker.ts';

describe('createAsker', () => {
  it('asks the sandbox for one pass with the agent and its settings, and returns what it printed', async () => {
    const { sandbox } = fakeSandbox({ asked: 'the answer' });
    const job = {
      name: 'triage-1',
      checks: [],
      skillsDir: null,
      claudeHome: '/c',
    } as unknown as Job;
    const controller = new AbortController();

    const answer = await createAsker({ sandbox, agent: claudeCode, secrets: { K: 'v' } })(
      { job, prompt: 'Judge {{THIS}}' },
      controller.signal,
    );

    expect(answer).toBe('the answer');
    expect(sandbox.ask).toHaveBeenCalledWith({
      job,
      secrets: { K: 'v' },
      agent: claudeCode,
      settings: expect.objectContaining({ extraArgs: [] }),
      prompt: 'Judge {{THIS}}',
      signal: controller.signal,
    });
  });
});
