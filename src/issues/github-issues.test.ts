import { fetchIssues, fetchOpenBlockers, fetchSpec } from './github-issues.ts';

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

    const issues = await fetchIssues({ gh, numbers: [] });

    expect(issues).toEqual([
      {
        number: 670,
        title: 'Title',
        body: 'Body',
        url: 'https://github.com/me/app/issues/1',
        parent: null,
        areas: [],
      },
      {
        number: 671,
        title: 'Title',
        body: 'Body',
        url: 'https://github.com/me/app/issues/1',
        parent: 669,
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

    const [issue] = await fetchIssues({ gh, numbers: [] });

    expect(issue?.areas).toEqual(['dashboard', 'hooks']);
  });

  it('takes the issues named, whatever their label or blockers', async () => {
    const gh = vi.fn(async (args: readonly string[]) =>
      JSON.stringify(raw({ number: Number(args[2]), labels: [] })),
    );

    const issues = await fetchIssues({ gh, numbers: [12, 7] });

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
