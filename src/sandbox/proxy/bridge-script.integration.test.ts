import { spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { BRIDGE_SCRIPT } from './bridge-script.ts';
import { startProxy } from './start-proxy.ts';
import type { HostEvent } from './types.ts';

const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() =>
        resolve(typeof address === 'object' && address !== null ? address.port : 0),
      );
    });
  });

describe('the bridge script', () => {
  it('carries a TCP connection on its port to the proxy socket', async ({ tempDir }) => {
    const events: HostEvent[] = [];
    const proxy = await startProxy({
      policy: { allow: [], mode: 'enforce' },
      listen: { socket: join(tempDir, 'p.sock') },
      onHost: (event) => events.push(event),
    });
    const script = join(tempDir, 'bridge.cjs');
    const ready = join(tempDir, 'ready');
    writeFileSync(script, BRIDGE_SCRIPT);
    const port = await freePort();
    const bridge = spawn(process.execPath, [script, String(port), join(tempDir, 'p.sock'), ready]);
    try {
      await vi.waitFor(() => expect(existsSync(ready)).toBe(true));
      const answer = await new Promise<string>((resolve) => {
        const socket = connect(port, '127.0.0.1');
        const chunks: string[] = [];
        socket.on('data', (chunk: Buffer) => chunks.push(chunk.toString()));
        socket.on('close', () => resolve(chunks.join('')));
        socket.write('CONNECT blocked.example:443 HTTP/1.1\r\n\r\n');
      });

      expect(answer).toContain('403 Forbidden');
      expect(events).toEqual([{ host: 'blocked.example', blocked: true }]);
    } finally {
      bridge.kill();
      proxy.close();
    }
  });
});
