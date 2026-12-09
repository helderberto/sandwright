import { formatAccessEvent, formatAccessLog } from './format-access-log.ts';

describe('formatAccessEvent', () => {
  it('writes time, kind, reason, identity and peer on one line', () => {
    expect(
      formatAccessEvent({
        at: '2026-12-09T10:00:00.000Z',
        kind: 'refused',
        reason: 'identity off the list',
        login: 'you@example.com',
        peer: '203.0.113.9',
      }),
    ).toBe('2026-12-09T10:00:00.000Z refused: identity off the list you@example.com 203.0.113.9');
  });

  it('leaves out what an event lacks', () => {
    expect(
      formatAccessEvent({ at: '2026-12-09T10:00:00.000Z', kind: 'revoked', device: 'Laptop' }),
    ).toBe('2026-12-09T10:00:00.000Z revoked Laptop');
  });
});

describe('formatAccessLog', () => {
  it('says when nothing happened', () => {
    expect(formatAccessLog([])).toBe('No remote access events yet.');
  });
});
