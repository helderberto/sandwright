import { addSubscription, loadVapidKeys, removeSubscription } from '#/push';
import type { PushControl } from '#/dashboard';
import { PUSH_FILES } from './report-files.ts';

// What the dashboard offers a phone that subscribes to the morning report.
export const pushControl: PushControl = {
  publicKey: async () => (await loadVapidKeys(PUSH_FILES.keysFile)).publicKey,
  subscribe: async (subscription) =>
    addSubscription({ file: PUSH_FILES.subscriptionsFile, subscription }),
  unsubscribe: async (endpoint) =>
    removeSubscription({ file: PUSH_FILES.subscriptionsFile, endpoint }),
};
