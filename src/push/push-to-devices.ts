import { removeSubscription, readSubscriptions } from './subscription-store.ts';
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
  fetchImpl,
}: {
  files: PushFiles;
  message: PushMessage;
  fetchImpl?: typeof fetch;
}) => {
  const subscriptions = await readSubscriptions(files.subscriptionsFile);
  if (subscriptions.length === 0) {
    return;
  }
  const keys = await loadVapidKeys(files.keysFile);
  const payload = JSON.stringify(message);
  await Promise.all(
    subscriptions.map(async (subscription) => {
      const result = await sendPush({
        subscription,
        payload,
        keys,
        ...(fetchImpl === undefined ? {} : { fetchImpl }),
      });
      if (result === 'gone') {
        await removeSubscription({
          file: files.subscriptionsFile,
          endpoint: subscription.endpoint,
        });
      }
    }),
  );
};
