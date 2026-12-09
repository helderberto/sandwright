import { sendDueReport } from './send-due-report.ts';

const at = (hhmm: string) => new Date(`2026-01-10T${hhmm}:00`);

const deps = (overrides: Partial<Parameters<typeof sendDueReport>[0]> = {}) => ({
  at: '08:00',
  now: at('08:00'),
  readLastSent: vi.fn(async () => null),
  writeLastSent: vi.fn(async () => {}),
  build: vi.fn(async () => 'the report'),
  deliver: vi.fn(),
  ...overrides,
});

describe('sendDueReport', () => {
  it('delivers the report at the configured time and records it', async () => {
    const d = deps();

    expect(await sendDueReport(d)).toBe(true);
    expect(d.deliver).toHaveBeenCalledWith('the report');
    expect(d.writeLastSent).toHaveBeenCalledWith(at('08:00').toISOString());
  });

  it('stays quiet before the time', async () => {
    const d = deps({ now: at('07:00') });

    expect(await sendDueReport(d)).toBe(false);
    expect(d.deliver).not.toHaveBeenCalled();
  });

  it('sends once a day, also after a restart that remembers the last send', async () => {
    const lastSent = vi.fn(async () => at('08:00').toISOString());
    const first = deps({ now: at('09:00'), readLastSent: lastSent });
    const again = deps({ now: at('10:00'), readLastSent: lastSent });

    expect([await sendDueReport(first), await sendDueReport(again)]).toEqual([false, false]);
    expect(first.deliver).not.toHaveBeenCalled();
  });

  it('records the send before delivering, so a crash never repeats it', async () => {
    const order: string[] = [];
    const d = deps({
      writeLastSent: vi.fn(async () => {
        order.push('write');
      }),
      deliver: vi.fn(() => {
        order.push('deliver');
      }),
    });

    await sendDueReport(d);

    expect(order).toEqual(['write', 'deliver']);
  });
});
