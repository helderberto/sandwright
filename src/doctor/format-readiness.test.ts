import { formatReadiness } from './format-readiness.ts';

describe('formatReadiness', () => {
  it('prints each check and a ready line', () => {
    const checks = [
      { name: 'gh', ok: true, reason: 'signed in' },
      { name: 'disk', ok: true, reason: 'at least 1 GB free' },
    ];

    expect(formatReadiness({ readiness: { ok: true, checks }, color: false })).toBe(
      ['✓ gh: signed in', '✓ disk: at least 1 GB free', '', 'Ready.'].join('\n'),
    );
  });

  it('counts the failing checks', () => {
    const checks = [
      { name: 'gh', ok: false, reason: 'not signed in' },
      { name: 'stale', ok: true, reason: 'none' },
    ];

    expect(formatReadiness({ readiness: { ok: false, checks }, color: false })).toBe(
      ['✗ gh: not signed in', '✓ stale: none', '', 'Not ready: 1 check failing.'].join('\n'),
    );
  });
});
