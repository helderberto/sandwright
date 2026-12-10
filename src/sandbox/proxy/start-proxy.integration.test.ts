import { createServer, type Server } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { startProxy } from './start-proxy.ts';
import type { HostEvent, Policy, Proxy } from './types.ts';

const open = new Set<{ close: () => void }>();

afterEach(() => {
  open.forEach((thing) => thing.close());
  open.clear();
});

const origin = async () => {
  const hits = new Set<string>();
  const server: Server = createServer((req, res) => {
    hits.add(`${req.method} ${req.url}`);
    res.end(`hello ${req.headers.host}`);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  open.add({ close: () => server.closeAllConnections() });
  open.add({ close: () => server.close() });
  return { port: (server.address() as AddressInfo).port, hits };
};

const proxyOn = async ({
  tempDir,
  policy,
  refuse,
}: {
  tempDir: string;
  policy: Policy;
  refuse?: () => boolean;
}) => {
  const events: HostEvent[] = [];
  const proxy: Proxy = await startProxy({
    policy,
    listen: { socket: join(tempDir, 'p.sock') },
    onHost: (event) => events.push(event),
    refuse,
  });
  open.add(proxy);
  return { proxy, events, path: join(tempDir, 'p.sock') };
};

// Sends raw bytes to the proxy's socket and returns what comes back until it closes.
const talk = (path: string, raw: string) =>
  new Promise<string>((resolve) => {
    const socket = connect(path);
    const chunks: string[] = [];
    socket.on('data', (chunk: Buffer) => chunks.push(chunk.toString()));
    socket.on('close', () => resolve(chunks.join('')));
    socket.on('error', () => socket.destroy());
    socket.write(raw);
    socket.setTimeout(3000, () => socket.destroy());
  });

const ALLOW_ALL: Policy = { allow: ['127.0.0.1', 'localhost'], mode: 'enforce' };

describe('startProxy', () => {
  it('forwards plain http to an allowed host', async ({ tempDir }) => {
    const { port, hits } = await origin();
    const { path, events } = await proxyOn({ tempDir, policy: ALLOW_ALL, refuse: () => false });

    const answer = await talk(
      path,
      `GET http://127.0.0.1:${port}/x HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\n`,
    );

    expect(answer).toContain('200 OK');
    expect(answer).toContain(`hello 127.0.0.1:${port}`);
    expect([...hits]).toEqual(['GET /x']);
    expect(events).toEqual([{ host: '127.0.0.1', blocked: false }]);
  });

  it('tunnels a CONNECT to an allowed host', async ({ tempDir }) => {
    const { port } = await origin();
    const { path } = await proxyOn({ tempDir, policy: ALLOW_ALL, refuse: () => false });

    const answer = await talk(
      path,
      `CONNECT 127.0.0.1:${port} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\nGET /t HTTP/1.1\r\nHost: h\r\nConnection: close\r\n\r\n`,
    );

    expect(answer).toContain('200 Connection Established');
    expect(answer).toContain('hello h');
  });

  it('refuses a host off the list at once, with the line to add, and records it', async ({
    tempDir,
  }) => {
    const { port, hits } = await origin();
    const { path, events } = await proxyOn({
      tempDir,
      policy: { allow: ['ok.example'], mode: 'enforce' },
      refuse: () => false,
    });

    const answer = await talk(path, `CONNECT 127.0.0.1:${port} HTTP/1.1\r\n\r\n`);
    const http = await talk(
      path,
      `GET http://127.0.0.1:${port}/ HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\n`,
    );

    expect(answer).toContain('403 Forbidden');
    expect(answer).toContain('Add "127.0.0.1" to network.allow');
    expect(http).toContain('403 Forbidden');
    expect(hits.size).toBe(0);
    expect(events).toEqual([
      { host: '127.0.0.1', blocked: true },
      { host: '127.0.0.1', blocked: true },
    ]);
  });

  it('observe mode lets any host through and records it as reached', async ({ tempDir }) => {
    const { port } = await origin();
    const { path, events } = await proxyOn({
      tempDir,
      policy: { allow: [], mode: 'observe' },
      refuse: () => false,
    });

    const answer = await talk(
      path,
      `GET http://127.0.0.1:${port}/ HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\n`,
    );

    expect(answer).toContain('200 OK');
    expect(events).toEqual([{ host: '127.0.0.1', blocked: false }]);
  });

  describe('hardening', () => {
    it('refuses a name that resolves to host loopback, even when it is allowed', async ({
      tempDir,
    }) => {
      const { port, hits } = await origin();
      const { path } = await proxyOn({ tempDir, policy: ALLOW_ALL });

      const connectAnswer = await talk(path, `CONNECT localhost:${port} HTTP/1.1\r\n\r\n`);
      const httpAnswer = await talk(
        path,
        `GET http://localhost:${port}/ HTTP/1.1\r\nHost: localhost:${port}\r\n\r\n`,
      );

      expect(connectAnswer).toContain('403 Forbidden');
      expect(httpAnswer).toContain('403 Forbidden');
      expect(hits.size).toBe(0);
    });

    ['127.0.0.1', '[::1]', '10.1.2.3', '169.254.169.254', '[::ffff:127.0.0.1]', '0.0.0.0'].forEach(
      (literal) => {
        it(`refuses a CONNECT to the IP literal ${literal}, even when it is listed`, async ({
          tempDir,
        }) => {
          const { path } = await proxyOn({
            tempDir,
            policy: { allow: [literal], mode: 'enforce' },
          });

          const answer = await talk(path, `CONNECT ${literal}:80 HTTP/1.1\r\n\r\n`);

          expect(answer).toContain('403 Forbidden');
        });
      },
    );

    it('refuses an IP literal in observe mode too', async ({ tempDir }) => {
      const { port, hits } = await origin();
      const { path } = await proxyOn({ tempDir, policy: { allow: [], mode: 'observe' } });

      const answer = await talk(path, `CONNECT 127.0.0.1:${port} HTTP/1.1\r\n\r\n`);

      expect(answer).toContain('403 Forbidden');
      expect(hits.size).toBe(0);
    });

    it('refuses a request whose Host header names another host', async ({ tempDir }) => {
      const { port, hits } = await origin();
      const { path } = await proxyOn({ tempDir, policy: ALLOW_ALL, refuse: () => false });

      const answer = await talk(
        path,
        `GET http://127.0.0.1:${port}/ HTTP/1.1\r\nHost: evil.example\r\n\r\n`,
      );

      expect(answer).toContain('400 Bad Request');
      expect(hits.size).toBe(0);
    });

    it('refuses a request with both Content-Length and Transfer-Encoding', async ({ tempDir }) => {
      const { port, hits } = await origin();
      const { path } = await proxyOn({ tempDir, policy: ALLOW_ALL, refuse: () => false });

      const answer = await talk(
        path,
        `POST http://127.0.0.1:${port}/ HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nContent-Length: 4\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\nGET http://127.0.0.1:${port}/smuggled HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\n`,
      );

      expect(answer).toContain('400 Bad Request');
      expect(hits.size).toBe(0);
    });

    it('refuses a header section that is too large', async ({ tempDir }) => {
      const { path } = await proxyOn({ tempDir, policy: ALLOW_ALL, refuse: () => false });

      const answer = await talk(
        path,
        `GET http://127.0.0.1:80/ HTTP/1.1\r\nHost: 127.0.0.1\r\nX-Big: ${'a'.repeat(40_000)}\r\n\r\n`,
      );

      expect(answer).toMatch(/431|400/);
    });

    it('refuses an origin-form request and a CONNECT with userinfo', async ({ tempDir }) => {
      const { path } = await proxyOn({ tempDir, policy: ALLOW_ALL, refuse: () => false });

      expect(await talk(path, 'GET / HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n')).toContain('400');
      expect(await talk(path, 'CONNECT user@127.0.0.1:80 HTTP/1.1\r\n\r\n')).toContain('400');
    });
  });

  it('listens on a loopback port when asked', async () => {
    const proxy = await startProxy({
      policy: ALLOW_ALL,
      listen: { loopback: true },
      onHost: () => {},
    });
    open.add(proxy);

    expect('port' in proxy.endpoint && proxy.endpoint.port > 0).toBe(true);
  });
});
