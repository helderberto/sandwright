import { createContext } from 'react';

import type { HealthPayload } from './types';

// What the server panel shows beyond the connection: App provides it, the headers' pill reads it.
export interface ServerStatus {
  readonly health: HealthPayload | null;
  readonly receivedAt: number | null;
  readonly running: number;
  readonly maxAgents: number | null;
}

export const ServerContext = createContext<ServerStatus>({
  health: null,
  receivedAt: null,
  running: 0,
  maxAgents: null,
});
