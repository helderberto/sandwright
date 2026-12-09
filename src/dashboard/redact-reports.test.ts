import { redactReports } from './redact-reports.ts';

const secret = ['sk', 'live', 'f'.repeat(24)].join('_');

describe('redactReports', () => {
  it('masks secret-shaped text in every section', () => {
    const [stored] = redactReports([
      {
        at: '2026-01-10T08:00:00.000Z',
        report: {
          needsYou: [`#1 ${secret}`],
          merged: [{ title: `#2 ${secret}`, url: null }],
          reverted: [{ title: '#3 x', url: 'u', reason: secret }],
          flaky: [secret],
          costUsd: null,
          firstTry: { merged: 0, firstTry: 0 },
        },
      },
    ]);

    expect(JSON.stringify(stored)).not.toContain(secret);
    expect(stored?.report.needsYou).toEqual(['#1 ***']);
  });
});
