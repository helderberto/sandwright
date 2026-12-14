import type { ReadyCheck } from '#/doctor';
import type { PushMessage } from '#/push';
import { pushToPhones } from './push-to-phones.ts';

// Check names only: the push service carries it, so it names no path, issue or token.
export const readinessMessage = (started: readonly ReadyCheck[]): PushMessage => ({
  title: 'sandwright is not ready',
  body: `Failing: ${started.map(({ name }) => name).join(', ')}`,
  url: '/',
});

export const readinessToPhones = (started: readonly ReadyCheck[]) =>
  pushToPhones(readinessMessage(started));
