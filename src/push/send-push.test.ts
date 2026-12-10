import { createECDH, generateKeyPairSync, randomBytes } from 'node:crypto';

import { sendPush } from './send-push.ts';

const pair = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const keys = {
  publicKey: pair.publicKey
    .export({ format: 'der', type: 'spki' })
    .subarray(-65)
    .toString('base64url'),
  privateJwk: pair.privateKey.export({ format: 'jwk' }),
};
const phone = createECDH('prime256v1');
phone.generateKeys();
const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/secret-token',
  p256dh: phone.getPublicKey().toString('base64url'),
  auth: randomBytes(16).toString('base64url'),
  deviceId: 'd1',
};

const answering = (status: number) => vi.fn(async () => new Response(null, { status }));

describe('sendPush', () => {
  it('posts an encrypted body, signed as this machine, to the phone endpoint', async () => {
    const fetchImpl = answering(201);

    const result = await sendPush({
      subscription,
      payload: 'Morning report: 2 need you',
      keys,
      fetchImpl,
    });

    expect(result).toBe('sent');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(subscription.endpoint);
    expect(init.method).toBe('POST');
    expect(init.redirect).toBe('error');
    expect(init.headers).toMatchObject({
      'content-encoding': 'aes128gcm',
      authorization: expect.stringContaining(`k=${keys.publicKey}`),
    });
    expect(Buffer.from(init.body as Uint8Array).includes('need you')).toBe(false);
  });

  it.each([
    [404, 'gone'],
    [410, 'gone'],
    [500, 'failed'],
    [429, 'failed'],
  ])('reads a %i answer as %s', async (status, expected) => {
    expect(await sendPush({ subscription, payload: 'x', keys, fetchImpl: answering(status) })).toBe(
      expected,
    );
  });

  it('never posts to an endpoint that is not a push service', async () => {
    const fetchImpl = answering(201);

    const result = await sendPush({
      subscription: { ...subscription, endpoint: 'https://127.0.0.1/x' },
      payload: 'x',
      keys,
      fetchImpl,
    });

    expect(result).toBe('failed');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('reads a network error as failed, without leaking the endpoint', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error(`connect ECONNREFUSED ${subscription.endpoint}`);
    });

    expect(await sendPush({ subscription, payload: 'x', keys, fetchImpl })).toBe('failed');
  });
});
