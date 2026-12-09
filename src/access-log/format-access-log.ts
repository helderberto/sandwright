import { cleanEvent } from './clean-event.ts';
import type { AccessEvent } from './types.ts';

// Cleaned again: a journal line must not carry a newline from a device name.
export const formatAccessEvent = (raw: AccessEvent) => {
  const event = cleanEvent(raw);
  const head = event.reason === undefined ? event.kind : `${event.kind}: ${event.reason}`;
  return [event.at, head, event.login, event.device, event.peer]
    .filter((part) => part !== undefined)
    .join(' ');
};

export const formatAccessLog = (events: readonly AccessEvent[]) =>
  events.length === 0 ? 'No remote access events yet.' : events.map(formatAccessEvent).join('\n');
