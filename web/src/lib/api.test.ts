import { makeRun } from '#/test-support';

import {
  classifyFailure,
  fetchHealth,
  fetchLog,
  fetchMachine,
  fetchProjects,
  fetchRuns,
  fetchWork,
  HttpError,
  logUrl,
  parseRunsEvent,
} from './api';

describe('parseRunsEvent', () => {
  it('reads the runs out of an event payload', () => {
    const run = makeRun();

    expect(parseRunsEvent(JSON.stringify({ runs: [run] }))).toEqual([run]);
  });
});

describe('logUrl', () => {
  it('asks for the tail of a run log', () => {
    expect(logUrl({ id: 'a b', lines: 300 })).toBe('/api/runs/a%20b/log?lines=300');
  });
});

describe('fetchRuns', () => {
  it('returns the runs the server sends', async () => {
    const run = makeRun();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ runs: [run] })));

    await expect(fetchRuns(new AbortController().signal)).resolves.toEqual([run]);
  });

  it('rejects when the server answers with an error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 500 })));

    await expect(fetchRuns(new AbortController().signal)).rejects.toThrow('GET /api/runs: 500');
  });
});

describe('fetchHealth', () => {
  it('returns the running and installed versions', async () => {
    const health = { ok: true, version: '1.0.0', installed: '1.1.0', outdated: true };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(health));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchHealth(new AbortController().signal)).resolves.toEqual(health);
    expect(fetchMock).toHaveBeenCalledWith('/api/health', expect.anything());
  });
});

describe('fetchMachine', () => {
  it('reads the agent cap, the run defaults, the live watches and the plan usage', async () => {
    const machine = {
      theme: 'dracula',
      maxAgents: 4,
      defaults: { parallel: 2 },
      watches: [{ batchId: 'b1', nextCheckAt: null }],
      usage: {
        recordedAt: '2026-12-07T14:48:00.000Z',
        fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T18:00:00.000Z' },
        sevenDay: null,
      },
      queues: [
        {
          repo: '/code/app',
          checkedAt: '2026-12-07T14:48:00.000Z',
          ready: [{ number: 7, title: 'Sort', url: 'u', priority: 'high', blockers: [] }],
          blocked: [],
        },
      ],
      projects: [
        {
          id: '0123456789ab',
          repo: '/code/app',
          state: 'paused',
          dailyBudgetMs: null,
          parallel: 2,
        },
      ],
      failing: [{ name: 'gh', ok: false, reason: 'not signed in' }],
      batchQueues: [
        {
          repo: '/code/app',
          runner: 4242,
          batches: [{ id: 'a1b2c3', repo: '/code/app', argv: ['run'], addedAt: 't' }],
        },
      ],
    };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(machine));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchMachine(new AbortController().signal)).resolves.toEqual(machine);
    expect(fetchMock).toHaveBeenCalledWith('/api/machine', expect.anything());
  });

  it('reads the refused remote requests when the server sends them', async () => {
    const refusals = [{ at: '2026-12-09T10:00:00.000Z', kind: 'refused', reason: 'bad token' }];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ refusals })));

    await expect(fetchMachine(new AbortController().signal)).resolves.toMatchObject({ refusals });
  });

  it('reads no cap, no defaults, no watches, no usage and no queues from an older server', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: true, defaults: null })));

    await expect(fetchMachine(new AbortController().signal)).resolves.toEqual({
      maxAgents: null,
      defaults: {},
      watches: [],
      usage: null,
      queues: [],
      projects: [],
      batchQueues: [],
    });
  });
});

describe('fetchProjects', () => {
  it('maps each repo to its ready issues link', async () => {
    const url = 'https://github.com/acme/corpore/issues';
    const projects = [
      { repo: '/code/corpore', readyIssuesUrl: url },
      { repo: '/code/domus', readyIssuesUrl: null },
    ];
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ projects }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchProjects(new AbortController().signal)).resolves.toEqual({
      '/code/corpore': url,
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/projects', expect.anything());
  });
});

describe('fetchLog', () => {
  it('returns the log lines', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ lines: ['one', 'two'] })));

    await expect(fetchLog({ id: 'run-1', signal: new AbortController().signal })).resolves.toEqual([
      'one',
      'two',
    ]);
  });
});

describe('fetchWork', () => {
  it("asks for the run's work and returns it", async () => {
    const work = {
      baseBranch: 'main',
      commits: [{ sha: 'a1b2c3d', subject: 'feat: a' }],
      files: 1,
      added: 2,
      removed: 0,
    };
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ work }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchWork({ id: 'a b', signal: new AbortController().signal })).resolves.toEqual(
      work,
    );
    expect(fetchMock).toHaveBeenCalledWith('/api/runs/a%20b/work', expect.anything());
  });
});

describe('classifyFailure', () => {
  it('reads a 401 as a missing or wrong token', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ error: 'Unauthorized' }, { status: 401 })),
    );

    const error = await fetchRuns(new AbortController().signal).catch((caught: unknown) => caught);

    expect(classifyFailure(error)).toBe('unauthorized');
  });

  it('reads any other failure as the server being unreachable', () => {
    expect(classifyFailure(new HttpError({ url: '/api/runs', status: 502 }))).toBe('offline');
    expect(classifyFailure(new TypeError('Failed to fetch'))).toBe('offline');
  });
});
