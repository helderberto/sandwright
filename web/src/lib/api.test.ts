import { makeRun } from '@/test-support/make-run';

import { fetchLog, fetchRuns, logUrl, parseRunsEvent } from './api';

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

describe('fetchLog', () => {
  it('returns the log lines', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ lines: ['one', 'two'] })));

    await expect(fetchLog({ id: 'run-1', signal: new AbortController().signal })).resolves.toEqual([
      'one',
      'two',
    ]);
  });
});
