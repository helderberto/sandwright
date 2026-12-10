import { fetchReports } from './api';

const stored = {
  at: '2026-01-10T08:00:00.000Z',
  report: {
    needsYou: [],
    merged: [],
    reverted: [],
    flaky: [],
    costUsd: null,
    firstTry: { merged: 0, firstTry: 0 },
  },
};

describe('fetchReports', () => {
  it('returns the reports the server keeps, newest first', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ reports: [stored] }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchReports(new AbortController().signal)).resolves.toEqual([stored]);
    expect(fetchMock).toHaveBeenCalledWith('/api/reports', expect.anything());
  });
});
