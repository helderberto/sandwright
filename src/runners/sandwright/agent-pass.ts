import { appendFile } from 'node:fs/promises';
import { activityOf } from '#/agents';
import type { AgentRun, PassRequest } from '#/runners';
import type { RunOptions, RunResult } from '#/sandbox';
import { redact, type Job } from '#/shared';
import { IDLE_TIMEOUT_MS } from './constants.ts';
import { streamFacts, type IterationFacts } from './stream-facts.ts';

const ERROR_TAIL_CHARS = 4_000;

interface PassInput {
  readonly runCommand: (input: {
    command: string;
    stdin?: string;
    options: RunOptions;
  }) => Promise<RunResult>;
  // How many commits the pass has made so far.
  readonly commits: () => Promise<number>;
  readonly job: Pick<Job, 'model' | 'logPath'>;
  readonly request: PassRequest;
}

// One iteration: the agent's command once, its stream read line by line. A silent agent is killed.
const iterate = async ({
  input,
  number,
}: {
  input: PassInput;
  number: number;
}): Promise<IterationFacts> => {
  const { request, job } = input;
  const { command, stdin } = request.agent.headless({
    prompt: request.prompt,
    model: job.model,
    settings: request.settings,
  });
  // The stream arrives one line at a time: a local map holds them in order.
  const lines = new Map<number, string>();
  const idle = new AbortController();
  const watchdog = new Map<'timer', NodeJS.Timeout>();
  const arm = () => {
    clearTimeout(watchdog.get('timer'));
    watchdog.set(
      'timer',
      setTimeout(
        () => idle.abort(new Error(`The agent printed nothing for ${IDLE_TIMEOUT_MS / 1000}s`)),
        IDLE_TIMEOUT_MS,
      ),
    );
  };
  const signal = AbortSignal.any([request.signal, idle.signal]);
  arm();
  try {
    const result = await input.runCommand({
      command,
      stdin,
      options: {
        signal,
        onLine: (line) => {
          lines.set(lines.size, line);
          arm();
          void appendFile(job.logPath, `${line}\n`).catch(() => {});
          request.read?.({ type: 'raw', line, iteration: number, timestamp: new Date() });
          request.trackActivity(activityOf(line));
        },
      },
    });
    if (signal.aborted) {
      throw signal.reason;
    }
    if (result.exitCode !== 0) {
      const printed = `${[...lines.values()].join('\n')}\n${result.stderr}`.slice(
        -ERROR_TAIL_CHARS,
      );
      throw new Error(redact(`The agent exited ${result.exitCode}: ${printed.trim()}`));
    }
    return streamFacts([...lines.values()]);
  } finally {
    clearTimeout(watchdog.get('timer'));
  }
};

const signalIn = ({ text, signals }: { text: string; signals: readonly string[] | undefined }) =>
  signals?.find((signal) => text.includes(signal));

// An agent pass: the agent runs up to maxIterations times, stopping once it says a completion signal.
export const runAgentPass = async (input: PassInput): Promise<AgentRun> => {
  const { request } = input;
  const loop = async (
    done: readonly IterationFacts[],
  ): Promise<{ done: readonly IterationFacts[]; completionSignal: string | undefined }> => {
    const facts = await iterate({ input, number: done.length + 1 });
    const all = [...done, facts];
    const completionSignal = signalIn({ text: facts.text, signals: request.completionSignal });
    return completionSignal !== undefined || all.length >= request.maxIterations
      ? { done: all, completionSignal }
      : loop(all);
  };
  const { done, completionSignal } = await loop([]);
  const commits = await input.commits();
  return {
    iterations: done.map(({ report }) => report),
    commits: Array.from({ length: commits }),
    stdout: done.map(({ text }) => text).join('\n'),
    ...(completionSignal === undefined ? {} : { completionSignal }),
  };
};
