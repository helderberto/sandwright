import { randomBytes } from 'node:crypto';
import { it } from '#/test-support';
import { cloudflare, HOST, send } from './remote-fixture.ts';
import type { PushControl } from './types.ts';

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  keys: {
    p256dh: randomBytes(65).toString('base64url'),
    auth: randomBytes(16).toString('base64url'),
  },
};

const WRITES = [
  '/api/runs/20260101T000000-abc/stop',
  '/api/runs/20260101T000000-abc/retry',
  '/api/runs/20260101T000000-abc/continue',
  '/api/runs/20260101T000000-abc/resolve',
  '/api/runs/20260101T000000-abc/unresolve',
  '/api/runs/20260101T000000-abc/discard',
  '/api/runs/20260101T000000-abc/approve',
  '/api/batches/b1/stop',
  '/api/projects/0123456789ab/pause',
  '/api/projects/0123456789ab/resume',
  '/api/pairing',
  '/api/devices/0123abcd/revoke',
];

describe('remote sessions and push', () => {
  it("lets a remote session subscribe the device's own push endpoint", async ({ tempDir }) => {
    const push: PushControl = {
      publicKey: async () => 'key',
      subscribe: vi.fn(async () => {}),
      unsubscribe: vi.fn(async () => {}),
    };
    const { port, as, pair } = await cloudflare(tempDir, { push });
    const { cookie } = await pair('you@example.com');
    const headers = { ...as('you@example.com'), cookie, origin: `https://${HOST}` };

    const reply = await send({
      port,
      path: '/api/push/subscribe',
      method: 'POST',
      headers,
      body: subscription,
    });

    expect(reply.status).toBe(200);
    expect(push.subscribe).toHaveBeenCalledOnce();
  });

  it('still refuses every other write from a remote session', async ({ tempDir }) => {
    const { port, as, pair } = await cloudflare(tempDir);
    const { cookie } = await pair('you@example.com');
    const headers = { ...as('you@example.com'), cookie, origin: `https://${HOST}` };

    const statuses = await Promise.all(
      WRITES.map(
        async (path) => (await send({ port, path, method: 'POST', headers, body: {} })).status,
      ),
    );

    expect(statuses).toEqual(WRITES.map(() => 403));
  });

  it('refuses a push subscription from another origin or with no session', async ({ tempDir }) => {
    const push: PushControl = {
      publicKey: async () => 'key',
      subscribe: vi.fn(async () => {}),
      unsubscribe: vi.fn(async () => {}),
    };
    const { port, as, pair } = await cloudflare(tempDir, { push });
    const { cookie } = await pair('you@example.com');
    const send2 = async (extra: Record<string, string>) =>
      (
        await send({
          port,
          path: '/api/push/subscribe',
          method: 'POST',
          headers: { ...as('you@example.com'), origin: `https://${HOST}`, ...extra },
          body: subscription,
        })
      ).status;

    expect(await send2({ cookie, origin: 'https://evil.example.net' })).toBe(403);
    expect(await send2({})).toBe(401);
    expect(push.subscribe).not.toHaveBeenCalled();
  });
});
