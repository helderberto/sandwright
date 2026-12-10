import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readAccessLog, recordAccess } from '#/access-log';
import { it } from '#/test-support';
import { accessLogCommand, allowFromConfig, journalAndFile } from './dashboard-access.ts';

const printed = (log: { mock: { calls: unknown[][] } }) =>
  log.mock.calls.map((call) => String(call[0])).join('\n');

describe('accessLogCommand', () => {
  it('prints the recent events, oldest first', async ({ tempDir }) => {
    const file = join(tempDir, 'access.log');
    recordAccess({
      file,
      event: {
        at: '2026-12-09T10:00:00.000Z',
        kind: 'refused',
        reason: 'no identity',
        peer: '203.0.113.9',
      },
    });
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    expect(accessLogCommand({ file })).toBe(0);
    expect(printed(log)).toBe('2026-12-09T10:00:00.000Z refused: no identity 203.0.113.9');
  });

  it('says so when the log is empty', async ({ tempDir }) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    accessLogCommand({ file: join(tempDir, 'none.log') });

    expect(printed(log)).toBe('No remote access events yet.');
  });
});

describe('journalAndFile', () => {
  it('writes an event to the file and to the journal line', async ({ tempDir }) => {
    const file = join(tempDir, 'access.log');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    journalAndFile(file)({ at: '2026-12-09T10:00:00.000Z', kind: 'revoked', device: 'Laptop' });

    expect(readAccessLog({ file, limit: 5 })).toHaveLength(1);
    expect(printed(log)).toBe('2026-12-09T10:00:00.000Z revoked Laptop');
  });
});

describe('allowFromConfig', () => {
  const config = (allow: readonly string[]) =>
    JSON.stringify({
      remote: { provider: 'tailscale-serve', hostname: 'agents.example.com', allow },
    });

  it('reads the allow list from the config as it is now', async ({ tempDir }) => {
    const path = join(tempDir, 'config.json');
    await writeFile(path, config(['you@example.com', 'other@example.com']));
    const read = allowFromConfig(path);
    expect(await read()).toEqual(['you@example.com', 'other@example.com']);

    await writeFile(path, config(['you@example.com']));

    expect(await read()).toEqual(['you@example.com']);
  });

  it('lets nobody in when the config is broken or drops remote', async ({ tempDir }) => {
    const path = join(tempDir, 'config.json');
    await writeFile(path, '{ nope');
    expect(await allowFromConfig(path)()).toEqual([]);

    await writeFile(path, '{}');
    expect(await allowFromConfig(path)()).toEqual([]);
  });
});
