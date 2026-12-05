import { useEffect, useState } from 'react';

import { EVENTS_URL, fetchRuns, parseRunsEvent } from '@/lib/api';
import type { RunRecord } from '@/lib/types';

export type Connection = 'connecting' | 'live' | 'reconnecting' | 'offline';

const POLL_MS = 5000;
const RETRY_MS = 5000;

export interface RunsState {
  readonly runs: readonly RunRecord[] | null;
  readonly connection: Connection;
}

const connectionOf = (state: {
  readonly live: boolean;
  readonly unreachable: boolean;
  readonly loaded: boolean;
}): Connection => {
  if (state.live) {
    return 'live';
  }
  if (state.unreachable) {
    return 'offline';
  }
  return state.loaded ? 'reconnecting' : 'connecting';
};

// Runs pushed over server-sent events, polled every 5 s whenever the stream is down.
export const useRuns = (): RunsState => {
  const [runs, setRuns] = useState<readonly RunRecord[] | null>(null);
  const [live, setLive] = useState(false);
  const [unreachable, setUnreachable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const source = new EventSource(EVENTS_URL);
    const onRuns = (event: MessageEvent<string>) => {
      setRuns(parseRunsEvent(event.data));
      setLive(true);
      setUnreachable(false);
    };
    const onOpen = () => {
      setLive(true);
      setUnreachable(false);
    };
    const onError = () => {
      setLive(false);
      // A stream the browser gave up on never reconnects by itself: open a new one.
      if (source.readyState === EventSource.CLOSED) {
        setClosed(true);
      }
    };
    source.addEventListener('runs', onRuns);
    source.addEventListener('open', onOpen);
    source.addEventListener('error', onError);
    return () => {
      source.removeEventListener('runs', onRuns);
      source.removeEventListener('open', onOpen);
      source.removeEventListener('error', onError);
      source.close();
    };
  }, [attempt]);

  useEffect(() => {
    if (!closed) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setClosed(false);
      setAttempt((count) => count + 1);
    }, RETRY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [closed]);

  useEffect(() => {
    if (live) {
      return undefined;
    }
    const controller = new AbortController();
    const poll = () => {
      fetchRuns(controller.signal).then(
        (fresh) => {
          setRuns(fresh);
          setUnreachable(false);
        },
        () => {
          if (!controller.signal.aborted) {
            setUnreachable(true);
          }
        },
      );
    };
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [live]);

  return { runs, connection: connectionOf({ live, unreachable, loaded: runs !== null }) };
};
