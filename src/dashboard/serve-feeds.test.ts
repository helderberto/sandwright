import type { ServerResponse } from 'node:http';
import { serveFollowUps, serveReports } from './serve-feeds.ts';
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
