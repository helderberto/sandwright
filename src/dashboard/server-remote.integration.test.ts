import { it, makeTestKey, signRs256 } from '#/test-support';
import { cloudflare, HOST, send } from './remote-fixture.ts';

describe('dashboard --remote with Cloudflare Access', () => {
  ['/', '/api/runs', '/api/health', '/api/machine', '/assets/app.js'].forEach((path) => {
    it(`answers 401 on ${path} with no token`, async ({ tempDir }) => {
      const { port } = await cloudflare(tempDir);

      const reply = await send({ port, path, headers: { host: HOST } });

      expect(reply.status).toBe(401);
      expect(reply.text).not.toContain('<html');
    });
  });

  it('answers 403 to a valid token for an identity off the list', async ({ tempDir }) => {
    const { port, as } = await cloudflare(tempDir);

    const reply = await send({ port, headers: as('stranger@example.com') });

    expect(reply.status).toBe(403);
  });

  const BAD_TOKENS: readonly (readonly [string, Record<string, unknown>])[] = [
    ['expired', { exp: 1 }],
    ['not yet valid', { nbf: Date.now() / 1000 + 3600 }],
    ['for another audience', { aud: ['other'] }],
    ['from another issuer', { iss: 'https://evil.cloudflareaccess.com' }],
  ];
  BAD_TOKENS.forEach(([name, over]) => {
    it(`answers 401 to a token that is ${name}`, async ({ tempDir }) => {
      const { port, token } = await cloudflare(tempDir);

      const reply = await send({
        port,
        headers: { host: HOST, 'cf-access-jwt-assertion': token('you@example.com', over) },
      });

      expect(reply.status).toBe(401);
    });
  });

  it('answers 401 to a token signed with another key', async ({ tempDir }) => {
    const { port } = await cloudflare(tempDir);
    const forged = signRs256({
      key: makeTestKey('k1'),
      payload: {
        iss: 'https://my-team.cloudflareaccess.com',
        aud: ['aud-tag'],
        exp: Date.now() / 1000 + 600,
        email: 'you@example.com',
      },
    });

    const reply = await send({ port, headers: { host: HOST, 'cf-access-jwt-assertion': forged } });

    expect(reply.status).toBe(401);
  });
});
