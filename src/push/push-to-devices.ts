import { readSubscriptions, saveSubscriptions } from './subscription-store.ts';
import { sendPush } from './send-push.ts';
import { loadVapidKeys } from './vapid-keys.ts';

export interface PushFiles {
  readonly keysFile: string;
  readonly subscriptionsFile: string;
}

// What the phone's worker shows. The url is a path on the dashboard: tapping opens it.
export interface PushMessage {
  readonly title: string;
  readonly body: string;
  readonly url: string;
}

// Pushes to every subscribed phone. One that is gone loses its subscription; one that fails
// is tried again with tomorrow's report.
export const pushToDevices = async ({
  files,
  message,
  isActive = () => true,
  fetchImpl,
}: {
  files: PushFiles;
  message: PushMessage;
  // A revoked device's subscription is skipped and dropped.
  isActive?: (deviceId: string) => boolean;
  fetchImpl?: typeof fetch;
}) => {
  const all = await readSubscriptions(files.subscriptionsFile);
  const active = all.filter(({ deviceId }) => isActive(deviceId));
  const keys = active.length === 0 ? null : await loadVapidKeys(files.keysFile);
  const payload = JSON.stringify(message);
  const results = await Promise.all(
    active.map(async (subscription) => ({
      subscription,
      result:
        keys === null
          ? 'failed'
          : await sendPush({
              subscription,
              payload,
              keys,
              ...(fetchImpl === undefined ? {} : { fetchImpl }),
            }),
    })),
  );
  const kept = results
    .filter(({ result }) => result !== 'gone')
    .map(({ subscription }) => subscription);
  if (kept.length !== all.length) {
    await saveSubscriptions({ file: files.subscriptionsFile, subscriptions: kept });
  }
};
