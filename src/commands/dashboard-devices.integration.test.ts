import { join } from 'node:path';
import { openPairing, pairDevice, readPairing } from '#/devices';
import { it } from '#/test-support';
import { devicesCommand, pairCommand } from './dashboard-devices.ts';

const filesIn = (tempDir: string) => ({
  devicesFile: join(tempDir, 'devices.json'),
  pairingFile: join(tempDir, 'pairing.json'),
});

const paired = (files: ReturnType<typeof filesIn>, name: string) =>
  pairDevice({ files, code: openPairing({ files, now: Date.now() }), name, now: Date.now() });

const printed = (log: { mock: { calls: unknown[][] } }) =>
  log.mock.calls.map((call) => String(call[0])).join('\n');

describe('devicesCommand', () => {
  it('lists paired devices', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    paired(files, 'iPhone');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    expect(await devicesCommand({ argv: [], files })).toBe(0);
    expect(printed(log)).toMatch(/^NAME +ID +PAIRED +LAST SEEN\niPhone +[0-9a-f]{8} /);
  });

  it('lists them as JSON, without hashes', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    paired(files, 'iPhone');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    await devicesCommand({ argv: ['--json'], files });

    expect(printed(log)).not.toContain('tokenHash');
    expect(JSON.parse(printed(log))).toMatchObject({ devices: [{ name: 'iPhone' }] });
  });

  it('revokes a device by name', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    paired(files, 'iPhone');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    expect(await devicesCommand({ argv: ['revoke', 'iPhone'], files })).toBe(0);
    expect(printed(log)).toMatch(/^Revoked iPhone \([0-9a-f]{8}\)\.$/);
    await devicesCommand({ argv: [], files });
    expect(printed(log)).toContain('No paired devices.');
  });

  it('tells the access log which device it revoked', async ({ tempDir }) => {
    const files = filesIn(tempDir);
    paired(files, 'iPhone');
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const record = vi.fn();

    await devicesCommand({ argv: ['revoke', 'iPhone'], files, record });

    expect(record).toHaveBeenCalledWith({
      at: expect.any(String),
      kind: 'revoked',
      device: 'iPhone',
    });
  });

  it('fails on a device it does not know', async ({ tempDir }) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(await devicesCommand({ argv: ['revoke', 'iPad'], files: filesIn(tempDir) })).toBe(1);
    expect(error).toHaveBeenCalledWith('No paired device iPad.');
  });
});

describe('pairCommand', () => {
  it('shows the code, the link and a QR code, then closes the window when stopped', async ({
    tempDir,
  }) => {
    const files = filesIn(tempDir);
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const stopping = new AbortController();

    const pairing = pairCommand({
      argv: [],
      files,
      hosts: ['my-mac.local', '192.168.1.20'],
      signal: stopping.signal,
    });
    await vi.waitFor(() => {
      expect(readPairing(files.pairingFile)).not.toBeNull();
    });
    stopping.abort();

    expect(await pairing).toBe(0);
    const text = printed(log);
    const code = /Pairing code: (\d{3}-\d{3})/.exec(text)?.[1] ?? '';
    expect(code).not.toBe('');
    expect(text).toContain(`http://my-mac.local:4477/?pair=${code.replace('-', '')}`);
    expect(text).toContain('http://192.168.1.20:4477/');
    expect(text).toMatch(/[▀▄█]/);
    expect(text).toContain('Pairing window closed.');
    expect(readPairing(files.pairingFile)).toBeNull();
  });
});
