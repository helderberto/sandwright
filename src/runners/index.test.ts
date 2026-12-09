import { claudeCode, codex } from '#/agents';
import type { Job } from '#/shared';
import { createSandcastleAsker, createSandcastleRunner, createSandcastleUpdater } from './index.ts';
import type { Gates } from './index.ts';
import { createAsker, createRunner, createUpdater } from './sandcastle/index.ts';

vi.mock('./sandcastle/index.ts', () => ({
  createAsker: vi.fn(() => vi.fn()),
  createPreflight: vi.fn(),
  createRunner: vi.fn(() => vi.fn()),
  createUpdater: vi.fn(() => vi.fn()),
  sandcastleSandbox: {},
}));

const jobOf = (agent: Job['agent']) => ({ agent }) as Job;
const gates = {} as Gates;
const context = {} as Parameters<ReturnType<typeof createSandcastleRunner>>[1];

describe('the Sandcastle factories', () => {
  it('run each job with the agent the job names', () => {
    const runner = createSandcastleRunner({ secrets: {}, gates });
    void runner(jobOf('codex'), context);
    void runner(jobOf('claude-code'), context);

    expect(vi.mocked(createRunner).mock.calls.map(([options]) => options.agent)).toEqual([
      codex,
      claudeCode,
    ]);
  });

  it('ask and update with the job agent too', () => {
    const signal = new AbortController().signal;
    void createSandcastleAsker({})({ job: jobOf('codex'), prompt: 'p' }, signal);
    void createSandcastleUpdater({})({ job: jobOf('codex'), base: 'main' }, signal);

    expect(vi.mocked(createAsker).mock.calls[0]?.[0].agent).toBe(codex);
    expect(vi.mocked(createUpdater).mock.calls[0]?.[0].agent).toBe(codex);
  });
});
