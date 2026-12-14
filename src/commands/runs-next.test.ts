import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import type { IssueQueue } from '#/queue';
import { runRecord } from '#/test-support';
import type { RunRecord } from '#/shared';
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
  records = [],
}: {
  json: boolean;
  records?: readonly RunRecord[];
  writeQueue?: (queue: IssueQueue) => Promise<void>;
}) =>
  runsNext({
    tools: { gh, writeQueue, records: async () => records },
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

  it('shows a chain stopped by a stuck blocker, in the text and the JSON', async () => {
    const records = [
      runRecord({
        id: 'run-4',
        status: 'incomplete',
        issue: { number: 4, title: 'Issue 4' },
        prUrl: 'https://github.com/me/app/pull/4',
        error: 'Not merged: origin/main moved, and the branch conflicts with it in a.ts',
      }),
    ];

    await expect(next({ json: false, records })).resolves.toContain(
      '\nStuck:\n  #6 waits on #4, stuck: conflicts with main',
    );
    const json = JSON.parse(await next({ json: true, records }));
    expect(json.stuck).toEqual([expect.objectContaining({ issue: 6, blocker: 4 })]);
  });

  it('names the next due chore in the text and the JSON, and saves it', async () => {
    const writeQueue = vi.fn(async () => undefined);
    const chores = [{ every: 'daily', brief: 'chores/deps.md' }];
    const choreGh = vi.fn<Exec>(async (args) => (args[0] === 'pr' ? '[]' : gh(args)));
    const run = (json: boolean) =>
      runsNext({
        tools: { gh: choreGh, writeQueue, records: async () => [] },
        options: { repo: '/code/app', labels: DEFAULT_LABEL_NAMES, json, now: NOW, chores },
      });

    await expect(run(false)).resolves.toMatch(/\nNext chore: chores\/deps\.md, due \d{4}-/);
    expect(JSON.parse(await run(true)).chore).toEqual({
      brief: 'chores/deps.md',
      at: expect.any(String),
    });
    expect(writeQueue).toHaveBeenCalledWith(expect.objectContaining({ chore: expect.anything() }));
  });
});
