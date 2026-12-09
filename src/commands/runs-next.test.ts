import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import type { IssueQueue } from '#/queue';
import { runsNext } from './runs-next.ts';

const raw = ({
  number,
  labels = [],
  blockers = [],
}: {
  number: number;
  labels?: readonly string[];
  blockers?: readonly number[];
}) => ({
  number,
  title: `Issue ${number}`,
  body: 'Body',
  url: `https://github.com/me/app/issues/${number}`,
  labels: ['agent-ready', ...labels].map((name) => ({ name })),
  blockedBy: { nodes: blockers.map((blocker) => ({ number: blocker, state: 'OPEN' })) },
  parent: null,
});

const gh = vi.fn<Exec>(async () =>
  JSON.stringify([
    raw({ number: 4 }),
    raw({ number: 9, labels: ['priority:high'] }),
    raw({ number: 2, labels: ['priority:low'] }),
    raw({ number: 6, labels: ['priority:high'], blockers: [4] }),
  ]),
);

const NOW = new Date('2026-12-07T10:00:00.000Z');

const next = ({
  json,
  writeQueue = vi.fn(async () => undefined),
}: {
  json: boolean;
  writeQueue?: (queue: IssueQueue) => Promise<void>;
}) =>
  runsNext({
    tools: { gh, writeQueue },
    options: { repo: '/code/app', labels: DEFAULT_LABEL_NAMES, json, now: NOW },
  });

describe('runsNext', () => {
  it('lists ready issues in run order, then blocked ones with what they wait for', async () => {
    await expect(next({ json: false })).resolves.toBe(
      [
        'Up next:',
        '  1. #9  high    Issue 9',
        '  2. #4  normal  Issue 4',
        '  3. #2  low     Issue 2',
        '',
        'Blocked:',
        '  #6  high  Issue 6  waits for #4',
      ].join('\n'),
    );
  });

  it('prints the same queue as JSON for scripts', async () => {
    const output: unknown = JSON.parse(await next({ json: true }));

    expect(output).toEqual({
      repo: '/code/app',
      checkedAt: '2026-12-07T10:00:00.000Z',
      ready: [9, 4, 2].map((number) => expect.objectContaining({ number, blockers: [] })),
      blocked: [
        {
          number: 6,
          title: 'Issue 6',
          url: 'https://github.com/me/app/issues/6',
          priority: 'high',
          blockers: [4],
        },
      ],
    });
  });

  it('saves the queue for the dashboard, and still prints when saving fails', async () => {
    const writeQueue = vi.fn(async () => {
      throw new Error('disk full');
    });

    await expect(next({ json: false, writeQueue })).resolves.toContain('Up next:');
    expect(writeQueue).toHaveBeenCalledWith(
      expect.objectContaining({ repo: '/code/app', checkedAt: NOW.toISOString() }),
    );
  });
});
