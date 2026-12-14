import { appendFile } from 'node:fs/promises';
import { claudeCode, codex, type Agent } from '#/agents';
import type { PassRequest } from '#/runners';
import type { RunOptions, RunResult } from '#/sandbox';
import { runAgentPass } from './agent-pass.ts';

vi.mock('node:fs/promises', () => ({ appendFile: vi.fn(async () => {}) }));

const agent: Agent = {
  ...claudeCode,
  headless: ({ prompt }) => ({ command: 'agent --go', stdin: prompt }),
};

const codexAgent: Agent = { ...codex, headless: agent.headless };

const text = (message: string) =>
  JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: message }] } });

const request = (overrides: Partial<PassRequest> = {}): PassRequest => ({
  agent,
  settings: { extraArgs: [], config: {} },
  prompt: 'do it',
  maxIterations: 3,
  signal: new AbortController().signal,
  trackActivity: vi.fn(),
  ...overrides,
});

interface Call {
  readonly command: string;
  readonly stdin: string | undefined;
}

const harness = (
  turns: readonly { lines: readonly string[]; exitCode?: number; stderr?: string }[],
) => {
  const calls: Call[] = [];
  const runCommand = vi.fn(
    async (input: { command: string; stdin?: string; options: RunOptions }): Promise<RunResult> => {
      const turn = turns[Math.min(calls.length, turns.length - 1)];
      calls.push({ command: input.command, stdin: input.stdin });
      turn?.lines.forEach((line) => input.options.onLine?.(line));
      return {
        exitCode: turn?.exitCode ?? 0,
        stdout: '',
        stderr: turn?.stderr ?? '',
      };
    },
  );
  const run = (overrides: Partial<PassRequest> = {}) =>
    runAgentPass({
      runCommand,
      commits: async () => 2,
      job: { model: 'm', logPath: '/log' },
      request: request(overrides),
    });
  return { run, calls, runCommand };
};

describe('runAgentPass, the model', () => {
  it("runs the pass on the request's model, else the job's", async () => {
    const models = vi.fn<(model: string) => void>();
    const spy: Agent = {
      ...agent,
      headless: ({ prompt, model }) => {
        models(model);
        return { command: 'agent --go', stdin: prompt };
      },
    };
    const { run } = harness([{ lines: [] }]);

    await run({ agent: spy, maxIterations: 1 });
    await run({ agent: spy, maxIterations: 1, model: 'asked' });

    expect(models.mock.calls.map(([model]) => model)).toEqual(['m', 'asked']);
  });
});

describe('runAgentPass', () => {
  it('runs the agent command with the prompt on stdin', async () => {
    const { run, calls } = harness([{ lines: [text('hi')] }]);

    await run({ maxIterations: 1 });

    expect(calls).toEqual([{ command: 'agent --go', stdin: 'do it' }]);
  });

  it('stops at the first iteration that says a completion signal', async () => {
    const { run, calls } = harness([
      { lines: [text('working')] },
      { lines: [text('all done <promise>COMPLETE</promise>')] },
    ]);

    const result = await run({ completionSignal: ['<promise>COMPLETE</promise>'] });

    expect(calls).toHaveLength(2);
    expect(result.completionSignal).toBe('<promise>COMPLETE</promise>');
    expect(result.iterations).toHaveLength(2);
    expect(result.stdout).toContain('all done');
  });

  it('stops after maxIterations with no signal', async () => {
    const { run, calls } = harness([{ lines: [text('still going')] }]);

    const result = await run({ maxIterations: 2, completionSignal: ['<x>'] });

    expect(calls).toHaveLength(2);
    expect(result.completionSignal).toBeUndefined();
  });

  it('reports the commits the pass made', async () => {
    const { run } = harness([{ lines: [] }]);

    expect((await run({ maxIterations: 1 })).commits).toHaveLength(2);
  });

  it('hands each line to read as a raw event, and logs it', async () => {
    const read = vi.fn();
    const { run } = harness([{ lines: ['a line'] }]);

    await run({ maxIterations: 1, read });

    expect(read).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'raw', line: 'a line', iteration: 1 }),
    );
    expect(appendFile).toHaveBeenCalledWith('/log', 'a line\n');
  });

  it("marks activity from the run's agent's own parser", async () => {
    const trackActivity = vi.fn();
    const { run } = harness([{ lines: [text('Looking at the form.')] }]);

    await run({ maxIterations: 1, trackActivity });

    expect(trackActivity).toHaveBeenCalledWith('Looking at the form.');
  });

  it('marks activity from a Codex line', async () => {
    const trackActivity = vi.fn();
    const line = JSON.stringify({
      type: 'item.started',
      item: { id: 'item_1', type: 'command_execution', command: 'npm test', status: 'in_progress' },
    });
    const { run } = harness([{ lines: [line] }]);

    await run({ maxIterations: 1, trackActivity, agent: codexAgent });

    expect(trackActivity).toHaveBeenCalledWith('Running npm test');
  });

  it('throws what the agent printed when it exits nonzero', async () => {
    const { run } = harness([
      { lines: [text('Claude usage limit reached')], exitCode: 1, stderr: 'boom' },
    ]);

    await expect(run()).rejects.toThrow(/exited 1[\s\S]*usage limit reached[\s\S]*boom/);
  });

  it('throws the abort reason when the signal aborts', async () => {
    const controller = new AbortController();
    controller.abort(new Error('stopped'));
    const { run } = harness([{ lines: [], exitCode: 137 }]);

    await expect(run({ signal: controller.signal })).rejects.toThrow('stopped');
  });
});
