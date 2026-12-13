import { claudeCode, codex } from '#/agents';
import type { Job } from '#/shared';
import {
  createJobAsker,
  createJobPreflight,
  createJobRunner,
  createJobUpdater,
  createMainPreflight,
} from './index.ts';
import type { Gates } from './index.ts';
import { createAsker, createPreflight, createRunner, createUpdater } from './pipeline/index.ts';

vi.mock('./pipeline/index.ts', () => ({
  createAsker: vi.fn(() => vi.fn()),
  createPreflight: vi.fn(),
  createRunner: vi.fn(() => vi.fn()),
  createUpdater: vi.fn(() => vi.fn()),
}));

const jobOf = (agent: Job['agent']) => ({ agent }) as Job;
const gates = {} as Gates;
const context = {} as Parameters<ReturnType<typeof createJobRunner>>[1];

describe('the job factories', () => {
  it('run each job with the agent the job names', () => {
    const runner = createJobRunner({ secrets: {}, gates });
    void runner(jobOf('codex'), context);
    void runner(jobOf('claude-code'), context);

    expect(vi.mocked(createRunner).mock.calls.map(([options]) => options.agent)).toEqual([
      codex,
      claudeCode,
    ]);
  });

  it('ask and update with the job agent too', () => {
    const signal = new AbortController().signal;
    void createJobAsker({})({ job: jobOf('codex'), prompt: 'p' }, signal);
    void createJobUpdater({})({ job: jobOf('codex'), base: 'main' }, signal);

    expect(vi.mocked(createAsker).mock.calls[0]?.[0].agent).toBe(codex);
    expect(vi.mocked(createUpdater).mock.calls[0]?.[0].agent).toBe(codex);
  });

  it('reruns failing files serially in the batch preflight, but not in the check of main', () => {
    createJobPreflight({});
    createMainPreflight({});

    expect(vi.mocked(createPreflight).mock.calls.map(([options]) => options.serialRerun)).toEqual([
      undefined,
      false,
    ]);
  });
});
