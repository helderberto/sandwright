import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Mock } from 'vitest';
import type { Exec } from '#/exec';
import { watchIssues } from './watch-issues.ts';
import type { PickedIssue, Sleep } from './types.ts';

const POLL_MS = 5 * 60 * 1000;

const raw = ({ number, labels = [] }: { number: number; labels?: readonly string[] }) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  url: '',
  labels: ['agent-ready', ...labels].map((name) => ({ name })),
  blockedBy: { nodes: [] },
  parent: null,
});

const watchPolls = async ({
  answers,
  waits,
}: {
  answers: readonly (readonly ReturnType<typeof raw>[])[];
  waits: number;
}) => {
  const controller = new AbortController();
  const gh: Mock<Exec> = vi.fn<Exec>(async () =>
    JSON.stringify(answers[Math.min(gh.mock.calls.length, answers.length) - 1]),
  );
  const sleep = vi.fn<Sleep>(async () => {
    await new Promise((resolve) => setImmediate(resolve));
    if (sleep.mock.calls.length >= waits) {
      controller.abort();
    }
  });
  const start = vi.fn<(pick: PickedIssue) => Promise<string>>(async () => 'done');
  const onQueue = vi.fn();
  await watchIssues({
    labels: DEFAULT_LABEL_NAMES,
    gh,
    start,
    succeeded: () => true,
    limit: 1,
    pollMs: POLL_MS,
    dailyBudgetMs: null,
    signal: controller.signal,
    warn: vi.fn(),
    sleep,
    onQueue,
  });
  return { started: start.mock.calls.map(([pick]) => pick.issue.number), onQueue };
};

describe('watchIssues priority', () => {
  it('picks an issue whose priority was raised, at its next poll', async () => {
    const { started } = await watchPolls({
      answers: [
        [raw({ number: 3 }), raw({ number: 4 }), raw({ number: 9 })],
        [raw({ number: 4 }), raw({ number: 9, labels: ['priority:high'] })],
      ],
      waits: 3,
    });

    expect(started.slice(0, 2)).toEqual([3, 9]);
  });

  it('hands each poll its queue, ready issues in run order', async () => {
    const { onQueue } = await watchPolls({
      answers: [[raw({ number: 3 }), raw({ number: 5, labels: ['priority:high'] })]],
      waits: 1,
    });

    expect(onQueue).toHaveBeenCalledWith({
      ready: [
        expect.objectContaining({ number: 5, priority: 'high' }),
        expect.objectContaining({ number: 3, priority: 'normal' }),
      ],
      blocked: [],
    });
  });
});
