import { isPushService } from './allowed-endpoint.ts';
import { encryptPayload } from './encrypt-payload.ts';
import type { PushResult, PushSubscription, VapidKeys } from './types.ts';
import { vapidAuthorization } from './vapid-header.ts';

const TTL_S = 24 * 3600;

const GONE = [404, 410];

// One push. A phone that uninstalled the app answers 404 or 410: the caller drops its subscription.
// Nothing here puts the endpoint or the keys in an error.
export const sendPush = async ({
  subscription,
  payload,
  keys,
  fetchImpl = fetch,
  now = Date.now(),
}: {
  subscription: PushSubscription;
  payload: string;
  keys: VapidKeys;
  fetchImpl?: typeof fetch;
  now?: number;
}): Promise<PushResult> => {
  if (!isPushService(subscription.endpoint)) {
    return 'failed';
  }
  try {
    const response = await fetchImpl(subscription.endpoint, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
      headers: {
        authorization: vapidAuthorization({ endpoint: subscription.endpoint, keys, now }),
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        ttl: String(TTL_S),
        urgency: 'normal',
      },
      body: new Uint8Array(encryptPayload({ payload, ...subscription })),
    });
    if (response.ok) {
      return 'sent';
    }
    return GONE.includes(response.status) ? 'gone' : 'failed';
  } catch {
    return 'failed';
  }
};
