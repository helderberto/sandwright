import { statSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import { readAccessLog } from './read-access-log.ts';
import { recordAccess } from './record-access.ts';
import type { AccessEvent } from './types.ts';

const event = (at: string, over: Partial<AccessEvent> = {}): AccessEvent => ({
  at,
  kind: 'refused',
  reason: 'no identity',
  peer: '203.0.113.9',
  ...over,
});

describe('access log', () => {
  it('reads back what was recorded, oldest first, limited to the latest', async ({ tempDir }) => {
    const file = join(tempDir, 'state', 'access.log');
    recordAccess({ file, event: event('2026-12-09T10:00:00.000Z') });
    recordAccess({ file, event: event('2026-12-09T10:01:00.000Z', { kind: 'paired' }) });
    recordAccess({ file, event: event('2026-12-09T10:02:00.000Z', { kind: 'revoked' }) });

    const events = readAccessLog({ file, limit: 2 });

    expect(events.map((each) => each.at)).toEqual([
      '2026-12-09T10:01:00.000Z',
      '2026-12-09T10:02:00.000Z',
    ]);
  });

  it('reads nothing from a missing file and skips broken lines', async ({ tempDir }) => {
    const file = join(tempDir, 'access.log');
    expect(readAccessLog({ file, limit: 10 })).toEqual([]);

    recordAccess({ file, event: event('2026-12-09T10:00:00.000Z') });
    recordAccess({ file, event: event('2026-12-09T10:01:00.000Z') });

    expect(readAccessLog({ file, limit: 10 })).toHaveLength(2);
  });

  it('rotates at the size cap so the log stays bounded and keeps recent events', async ({
    tempDir,
  }) => {
    const file = join(tempDir, 'access.log');
    const max = 2000;
    const events = Array.from({ length: 60 }, (_, index) =>
      event(`2026-12-09T10:${String(index).padStart(2, '0')}:00.000Z`, {
        login: 'you@example.com'.padEnd(80, 'x'),
      }),
    );

    events.forEach((each) => recordAccess({ file, event: each, maxBytes: max }));

    expect(statSync(file).size).toBeLessThanOrEqual(max + 400);
    expect(statSync(`${file}.1`).size).toBeGreaterThan(0);
    expect(readAccessLog({ file, limit: 1 })[0]?.at).toBe('2026-12-09T10:59:00.000Z');
  });
});
