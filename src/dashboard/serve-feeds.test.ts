import type { ServerResponse } from 'node:http';
import { serveFollowUps, servePulls, serveReports } from './serve-feeds.ts';
import type { DashboardOptions } from './types.ts';

const reply = () => {
  const end = vi.fn();
  const res = { writeHead: vi.fn(), end } as unknown as ServerResponse;
  return { res, end };
};

const options = {} as DashboardOptions;

describe('serveFollowUps', () => {
  it('answers an empty list when nothing reads them', async () => {
    const { res, end } = reply();
    await serveFollowUps({ res, options });
    expect(end).toHaveBeenCalledWith(JSON.stringify({ followUps: [] }));
  });
});

describe('serveReports', () => {
  it('answers an empty list when nothing reads them', async () => {
    const { res, end } = reply();
    await serveReports({ res, options });
    expect(end).toHaveBeenCalledWith(JSON.stringify({ reports: [] }));
  });
});

describe('servePulls', () => {
  it('answers no states when nothing reads them', async () => {
    const { res, end } = reply();
    await servePulls({ res, options });
    expect(end).toHaveBeenCalledWith(JSON.stringify({ pulls: {} }));
  });

  it('answers the states it reads', async () => {
    const { res, end } = reply();
    const pulls = { 'https://github.com/me/app/pull/1': 'merged' } as const;
    await servePulls({ res, options: { ...options, readPulls: async () => pulls } });
    expect(end).toHaveBeenCalledWith(JSON.stringify({ pulls }));
  });
});
