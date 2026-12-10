import { FIELD_MAX_LENGTH } from './constants.ts';
import type { AccessEvent } from './types.ts';

const clean = (text: string | undefined) =>
  text?.replace(/\p{Cc}/gu, '').slice(0, FIELD_MAX_LENGTH);

const present = <Key extends string>(key: Key, value: string | undefined) =>
  value === undefined || value === '' ? {} : { [key]: value };

// Copies the known fields only, so a stray property can't reach the log.
export const cleanEvent = (event: AccessEvent): AccessEvent => ({
  at: event.at,
  kind: event.kind,
  ...(event.reason === undefined ? {} : { reason: event.reason }),
  ...present('login', clean(event.login)),
  ...present('peer', clean(event.peer)),
  ...present('device', clean(event.device)),
});
