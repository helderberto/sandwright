import type { IncomingMessage, ServerResponse } from 'node:http';
import { runsSignature } from '#/run-state';
import type { RunRecord } from '#/shared';
import { PING_MS, POLL_MS } from './constants.ts';
import { streamRuns } from './events.ts';
import { sessionSignal } from './session-signal.ts';
import type { DashboardOptions } from './types.ts';

// The live run stream. A revoked device's stream ends at the next check, not when it reconnects.
export const serveEvents = ({
  req,
  res,
  options,
  signal,
  session,
  readRuns,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  options: DashboardOptions;
  signal: AbortSignal;
  // Set for a device that needs a session: the stream ends when the session does.
  session: (() => boolean | Promise<boolean>) | null;
  readRuns: () => Promise<readonly RunRecord[]>;
}) => {
  const closed = new AbortController();
  req.once('close', () => closed.abort());
  const sources = {
    readRuns,
    signature: () => runsSignature(options.runsDir),
    pollMs: options.pollMs ?? POLL_MS,
    pingMs: options.pingMs ?? PING_MS,
  };
  const open = AbortSignal.any([closed.signal, signal]);
  const live =
    session === null
      ? open
      : sessionSignal({
          check: session,
          ms: sources.pollMs,
          signal: open,
          onEnd: () => res.end(),
        });
  return streamRuns({ res, sources, signal: live });
};
