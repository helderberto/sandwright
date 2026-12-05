import type { ServerResponse } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import type { RunRecord } from '#/shared';

export interface EventSources {
  readonly readRuns: () => Promise<readonly RunRecord[]>;
  readonly signature: () => Promise<string>;
  readonly pollMs: number;
  readonly pingMs: number;
}

const sendRuns = async ({
  res,
  readRuns,
}: {
  res: ServerResponse;
  readRuns: EventSources['readRuns'];
}) => {
  const runs = await readRuns();
  res.write(`event: runs\ndata: ${JSON.stringify({ runs })}\n\n`);
};

// Polls a cheap signature of the runs folder and sends every run again when it changes.
// Each tick schedules the next without returning it, so a long-lived stream holds no growing chain.
const watch = ({
  res,
  sources,
  previous,
  signal,
}: {
  res: ServerResponse;
  sources: EventSources;
  previous: string;
  signal: AbortSignal;
}) => {
  sleep(sources.pollMs, undefined, { signal })
    .then(async () => {
      const next = await sources.signature();
      if (next !== previous) {
        await sendRuns({ res, readRuns: sources.readRuns });
      }
      watch({ res, sources, previous: next, signal });
    })
    .catch(() => {
      if (!signal.aborted) {
        res.end();
      }
    });
};

export const streamRuns = async ({
  res,
  sources,
  signal,
}: {
  res: ServerResponse;
  sources: EventSources;
  signal: AbortSignal;
}) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-store',
    Connection: 'keep-alive',
  });
  const ping = setInterval(() => res.write(': ping\n\n'), sources.pingMs);
  signal.addEventListener('abort', () => clearInterval(ping), { once: true });
  const previous = await sources.signature();
  await sendRuns({ res, readRuns: sources.readRuns });
  watch({ res, sources, previous, signal });
};
