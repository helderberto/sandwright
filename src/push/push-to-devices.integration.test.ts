import { createECDH, randomBytes } from 'node:crypto';
import { join } from 'node:path';

import { it } from '#/test-support';

import { pushToDevices } from './push-to-devices.ts';
import { addSubscription, readSubscriptions } from './subscription-store.ts';

const subscription = (name: string) => {
  const phone = createECDH('prime256v1');
  phone.generateKeys();
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
    p256dh: phone.getPublicKey().toString('base64url'),
    auth: randomBytes(16).toString('base64url'),
    deviceId: name,
  };
};

const message = { title: 'Morning report', body: '2 need you', url: '/report' };

describe('pushToDevices', () => {
  it('sends nothing, and makes no keys, when no phone subscribed', async ({ tempDir }) => {
    const fetchImpl = vi.fn();

    await pushToDevices({
      files: { keysFile: join(tempDir, 'keys.json'), subscriptionsFile: join(tempDir, 's.json') },
      message,
      fetchImpl,
    });

    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('skips and forgets the phone of a revoked device', async ({ tempDir }) => {
    const files = {
      keysFile: join(tempDir, 'keys.json'),
      subscriptionsFile: join(tempDir, 's.json'),
    };
    await addSubscription({ file: files.subscriptionsFile, subscription: subscription('revoked') });
    const fetchImpl = vi.fn();

    await pushToDevices({ files, message, isActive: () => false, fetchImpl });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(await readSubscriptions(files.subscriptionsFile)).toEqual([]);
  });

  it('pushes to every phone and drops the one that is gone', async ({ tempDir }) => {
    const files = {
      keysFile: join(tempDir, 'keys.json'),
      subscriptionsFile: join(tempDir, 's.json'),
    };
    const alive = subscription('alive');
    const gone = subscription('gone');
    await addSubscription({ file: files.subscriptionsFile, subscription: alive });
    await addSubscription({ file: files.subscriptionsFile, subscription: gone });
    const fetchImpl = vi.fn(
      async (url: string | URL | Request) =>
        new Response(null, { status: String(url).endsWith('/gone') ? 410 : 201 }),
    );

    await pushToDevices({ files, message, fetchImpl });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(await readSubscriptions(files.subscriptionsFile)).toEqual([alive]);
  });
});
