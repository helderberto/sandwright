import { DEFAULT_LABEL_NAMES } from '#/labels';
import { fetchIssues, fetchOpenBlockers, fetchQueue, fetchSpec } from './github-issues.ts';

const raw = (overrides: Record<string, unknown>) => ({
  number: 1,
  title: 'Title',
  body: 'Body',
  url: 'https://github.com/me/app/issues/1',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: null,
  ...overrides,
});

describe('fetchIssues', () => {
  it('picks open agent-ready issues whose blockers are all closed, lowest number first', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ number: 671, parent: { number: 669 } }),
        raw({ number: 670, blockedBy: { nodes: [{ state: 'CLOSED' }] } }),
        raw({ number: 668, blockedBy: { nodes: [{ state: 'OPEN' }] } }),
        raw({ number: 667, labels: [{ name: 'hitl' }] }),
      ]),
    );

    const issues = await fetchIssues({ gh, numbers: [], labels: DEFAULT_LABEL_NAMES });

    expect(issues).toEqual([
      {
        number: 670,
        title: 'Title',
        body: 'Body',
        url: 'https://github.com/me/app/issues/1',
        parent: null,
        labels: ['agent-ready'],
        areas: [],
      },
      {
        number: 671,
        title: 'Title',
        body: 'Body',
        url: 'https://github.com/me/app/issues/1',
        parent: 669,
        labels: ['agent-ready'],
        areas: [],
      },
    ]);
    expect(gh).toHaveBeenCalledWith([
      'issue',
      'list',
      '--state',
      'open',
      '--limit',
      '300',
      '--json',
      'number,title,body,url,labels,blockedBy,parent',
    ]);
  });

  it('reads areas from area: labels', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({
          labels: [{ name: 'agent-ready' }, { name: 'area:dashboard' }, { name: 'area:hooks' }],
        }),
      ]),
    );

    const [issue] = await fetchIssues({ gh, numbers: [], labels: DEFAULT_LABEL_NAMES });

    expect(issue?.areas).toEqual(['dashboard', 'hooks']);
  });

  it('marks an issue labelled refactor', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ number: 1, labels: [{ name: 'agent-ready' }, { name: 'refactor' }] }),
        raw({ number: 2, labels: [{ name: 'agent-ready' }] }),
      ]),
    );

    const issues = await fetchIssues({ gh, numbers: [], labels: DEFAULT_LABEL_NAMES });

    expect(issues.map(({ refactor }) => refactor)).toEqual([true, undefined]);
  });

  it('takes the issues named, whatever their label or blockers', async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      JSON.stringify(raw({ number: Number(args[2]), labels: [] })),
    );

    const issues = await fetchIssues({ gh, numbers: [12, 7], labels: DEFAULT_LABEL_NAMES });

    expect(issues.map(({ number }) => number)).toEqual([7, 12]);
    expect(gh).toHaveBeenCalledWith([
      'issue',
      'view',
      '12',
      '--json',
      'number,title,body,url,labels,blockedBy,parent',
    ]);
  });
});

const labelled = (...names: readonly string[]) => [
  { name: 'agent-ready' },
  ...names.map((name) => ({ name })),
];

describe('fetchIssues by priority', () => {
  it('takes priority:high first, then unlabelled, then priority:low, number breaking ties', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ number: 1, labels: labelled('priority:low') }),
        raw({ number: 2 }),
        raw({ number: 3, labels: labelled('priority:high') }),
        raw({ number: 4 }),
        raw({ number: 5, labels: labelled('priority:high') }),
      ]),
    );

    const issues = await fetchIssues({ gh, numbers: [], labels: DEFAULT_LABEL_NAMES });

    expect(issues.map(({ number }) => number)).toEqual([3, 5, 2, 4, 1]);
  });

  it('never takes a blocked high-priority issue', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({
          number: 1,
          labels: labelled('priority:high'),
          blockedBy: { nodes: [{ number: 9, state: 'OPEN' }] },
        }),
        raw({ number: 2, labels: labelled('priority:low') }),
      ]),
    );

    const issues = await fetchIssues({ gh, numbers: [], labels: DEFAULT_LABEL_NAMES });

    expect(issues.map(({ number }) => number)).toEqual([2]);
  });
});

describe('fetchQueue', () => {
  it('lists ready issues in run order, and blocked ones with what they wait for', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ number: 1 }),
        raw({ number: 2, labels: labelled('priority:high') }),
        raw({
          number: 3,
          labels: labelled('priority:high'),
          blockedBy: {
            nodes: [
              { number: 1, state: 'OPEN' },
              { number: 8, state: 'CLOSED' },
            ],
          },
        }),
        raw({ number: 4, labels: [{ name: 'priority:high' }] }),
      ]),
    );

    const queue = await fetchQueue({ gh, labels: DEFAULT_LABEL_NAMES });

    expect(queue.ready).toMatchObject([
      { number: 2, priority: 'high', blockers: [] },
      { number: 1, priority: 'normal', blockers: [] },
    ]);
    expect(queue.blocked).toMatchObject([{ number: 3, priority: 'high', blockers: [1] }]);
  });
});

describe('fetchOpenBlockers', () => {
  it('lists the open blockers of each issue named', async () => {
    const blockers: Record<string, unknown> = {
      126: {
        nodes: [
          { number: 73, state: 'OPEN' },
          { number: 70, state: 'CLOSED' },
        ],
      },
      128: { nodes: [{ number: 70, state: 'CLOSED' }] },
      130: null,
    };
    const gh = vi.fn(async (args: readonly string[]) =>
      JSON.stringify(raw({ number: Number(args[2]), blockedBy: blockers[args[2] ?? ''] })),
    );

    await expect(fetchOpenBlockers({ gh, numbers: [126, 128, 130] })).resolves.toEqual([
      { number: 126, blockers: [73] },
      { number: 128, blockers: [] },
      { number: 130, blockers: [] },
    ]);
  });
});

describe('fetchSpec', () => {
  it('reads the parent spec with its comments', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify({
        number: 669,
        title: 'Sortable tables',
        body: 'Spec body',
        comments: [{ body: 'Decision: sort on the server' }],
      }),
    );

    await expect(fetchSpec({ gh, number: 669 })).resolves.toEqual({
      number: 669,
      title: 'Sortable tables',
      body: 'Spec body',
      comments: ['Decision: sort on the server'],
    });
    expect(gh).toHaveBeenCalledWith([
      'issue',
      'view',
      '669',
      '--json',
      'number,title,body,comments',
    ]);
  });
});
