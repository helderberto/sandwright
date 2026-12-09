import { stat } from 'node:fs/promises';
import { join } from 'node:path';

import { it } from '#/test-support';

import {
  addSubscription,
  readSubscriptions,
  removeDeviceSubscriptions,
  removeSubscription,
} from './subscription-store.ts';

const phone = { endpoint: 'https://fcm.googleapis.com/a', p256dh: 'k', auth: 'a', deviceId: 'd1' };

describe('subscription store', () => {
  it('has none before a phone subscribes', async ({ tempDir }) => {
    expect(await readSubscriptions(join(tempDir, 'push.json'))).toEqual([]);
  });

  it('keeps a subscription in a file only its owner reads, one per endpoint', async ({
    tempDir,
  }) => {
    const file = join(tempDir, 'state', 'push.json');
    await addSubscription({ file, subscription: phone });
    await addSubscription({ file, subscription: { ...phone, auth: 'b' } });

    expect(await readSubscriptions(file)).toEqual([{ ...phone, auth: 'b' }]);
    expect((await stat(file)).mode & 0o777).toBe(0o600);
  });

  it('removes one endpoint, or every subscription of a revoked device', async ({ tempDir }) => {
    const file = join(tempDir, 'push.json');
    const other = { ...phone, endpoint: 'https://fcm.googleapis.com/b', deviceId: 'd2' };
    await addSubscription({ file, subscription: phone });
    await addSubscription({ file, subscription: other });

    await removeSubscription({ file, endpoint: phone.endpoint });
    expect(await readSubscriptions(file)).toEqual([other]);

    await removeDeviceSubscriptions({ file, deviceId: 'd2' });
    expect(await readSubscriptions(file)).toEqual([]);
  });
});
