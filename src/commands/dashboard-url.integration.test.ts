import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dashboardUrl } from './dashboard-url.ts';

const listening = async (status: number) => {
  const server = createServer((_req, res) => res.writeHead(status).end('{}'));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
};

describe('dashboardUrl', () => {
  it('is the local dashboard when its health check answers', async () => {
    const server = await listening(200);
    const { port } = server.address() as AddressInfo;

    expect(await dashboardUrl(port)).toBe(`http://127.0.0.1:${port}`);
    server.close();
  });

  it('is null when the health check fails', async () => {
    const server = await listening(503);
    const { port } = server.address() as AddressInfo;

    expect(await dashboardUrl(port)).toBeNull();
    server.close();
  });
});
