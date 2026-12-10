import { cleanEvent } from './clean-event.ts';

describe('cleanEvent', () => {
  it('keeps the known fields and drops any other', () => {
    const event = {
      at: '2026-12-09T10:00:00.000Z',
      kind: 'refused',
      reason: 'bad token',
      peer: '127.0.0.1',
      cookie: 'sandwright_session=abc',
    } as const;

    expect(cleanEvent(event)).toEqual({
      at: '2026-12-09T10:00:00.000Z',
      kind: 'refused',
      reason: 'bad token',
      peer: '127.0.0.1',
    });
  });

  it('strips control characters and caps the length of free text', () => {
    const cleaned = cleanEvent({
      at: '2026-12-09T10:00:00.000Z',
      kind: 'paired',
      login: `a@example.com\n${'x'.repeat(500)}`,
      device: 'Lap\u0000top',
    });

    expect(cleaned.login).toHaveLength(200);
    expect(cleaned.login).not.toContain('\n');
    expect(cleaned.device).toBe('Laptop');
  });
});
