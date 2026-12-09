import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { PushSubscription } from './types.ts';

const isSubscription = (value: unknown): value is PushSubscription => {
  const entry = value as Partial<Record<keyof PushSubscription, unknown>> | null;
  return (
    typeof entry?.endpoint === 'string' &&
    typeof entry.p256dh === 'string' &&
    typeof entry.auth === 'string' &&
    typeof entry.deviceId === 'string'
  );
};

export const readSubscriptions = async (file: string): Promise<readonly PushSubscription[]> => {
  try {
    const value = JSON.parse(await readFile(file, 'utf8')) as { subscriptions?: unknown } | null;
    return Array.isArray(value?.subscriptions) ? value.subscriptions.filter(isSubscription) : [];
  } catch {
    return [];
  }
};

// Each endpoint is a secret URL that reaches a phone: the file is mode 600.
export const saveSubscriptions = async ({
  file,
  subscriptions,
}: {
  file: string;
  subscriptions: readonly PushSubscription[];
}) => {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify({ subscriptions })}\n`, { mode: 0o600 });
  await chmod(file, 0o600);
};

// One subscription per endpoint: a phone that subscribes again replaces its old one.
export const addSubscription = async ({
  file,
  subscription,
}: {
  file: string;
  subscription: PushSubscription;
}) => {
  const others = (await readSubscriptions(file)).filter(
    ({ endpoint }) => endpoint !== subscription.endpoint,
  );
  await saveSubscriptions({ file, subscriptions: [...others, subscription] });
};

export const removeSubscription = async ({
  file,
  endpoint,
}: {
  file: string;
  endpoint: string;
}) => {
  const subscriptions = await readSubscriptions(file);
  await saveSubscriptions({
    file,
    subscriptions: subscriptions.filter((each) => each.endpoint !== endpoint),
  });
};

// A revoked device stops getting pushes.
export const removeDeviceSubscriptions = async ({
  file,
  deviceId,
}: {
  file: string;
  deviceId: string;
}) => {
  const subscriptions = await readSubscriptions(file);
  await saveSubscriptions({
    file,
    subscriptions: subscriptions.filter((each) => each.deviceId !== deviceId),
  });
};
