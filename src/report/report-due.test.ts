import { isReportDue } from './report-due.ts';

const at = (hhmm: string) => new Date(`2026-01-10T${hhmm}:00`);

describe('isReportDue', () => {
  it('waits for the configured time', () => {
    expect(isReportDue({ at: '08:00', now: at('07:59'), lastSentAt: null })).toBe(false);
  });

  it('is due from the configured time when none went today', () => {
    expect(isReportDue({ at: '08:00', now: at('08:00'), lastSentAt: null })).toBe(true);
    expect(
      isReportDue({ at: '08:00', now: at('13:00'), lastSentAt: at('08:00').toISOString() }),
    ).toBe(false);
  });

  it('is due again the next day', () => {
    const yesterday = new Date(at('08:01').getTime() - 24 * 3_600_000).toISOString();

    expect(isReportDue({ at: '08:00', now: at('08:00'), lastSentAt: yesterday })).toBe(true);
  });

  it('sends a missed report once the machine is back', () => {
    const twoDaysAgo = new Date(at('08:00').getTime() - 48 * 3_600_000).toISOString();

    expect(isReportDue({ at: '08:00', now: at('20:00'), lastSentAt: twoDaysAgo })).toBe(true);
  });
});
