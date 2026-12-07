import { setTimeout as delay } from 'node:timers/promises';

interface Server {
  readonly close: () => Promise<void>;
}

export interface SuperviseOptions {
  // Starts the server, on the same port and token each time.
  readonly start: () => Promise<Server>;
  // What the install looks like now: a change restarts the server.
  readonly readStamp: () => Promise<string>;
  readonly intervalMs: number;
  readonly signal: AbortSignal;
  readonly onRestart?: (stamp: string) => void;
}

const watch = async ({
  options,
  server,
  stamp,
}: {
  options: SuperviseOptions;
  server: Server;
  stamp: string;
}): Promise<void> => {
  await delay(options.intervalMs, undefined, { signal: options.signal }).catch(() => undefined);
  if (options.signal.aborted) {
    return server.close();
  }
  // A file half written mid-update reads as no change yet.
  const next = await options.readStamp().catch(() => stamp);
  if (next === stamp) {
    return watch({ options, server, stamp });
  }
  options.onRestart?.(next);
  await server.close();
  return watch({ options, server: await options.start(), stamp: next });
};

// Runs the dashboard until the signal aborts, restarting it whenever the install changes.
export const superviseDashboard = async (options: SuperviseOptions) => {
  const stamp = await options.readStamp();
  return watch({ options, server: await options.start(), stamp });
};
