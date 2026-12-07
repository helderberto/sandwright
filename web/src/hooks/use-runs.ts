import { useEffect, useState } from 'react';

import { classifyFailure, EVENTS_URL, fetchRuns, parseRunsEvent, type Failure } from '@/lib/api';
import type { RunRecord } from '@/lib/types';

export type Connection = 'connecting' | 'live' | 'reconnecting' | 'offline' | 'unauthorized';

const POLL_MS = 5000;
const RETRY_MS = 5000;

export interface RunsState {
  readonly runs: readonly RunRecord[] | null;
  readonly connection: Connection;
  // When the latest list arrived, in ms since the epoch.
  readonly receivedAt: number | null;
}

const connectionOf = (state: {
  readonly live: boolean;
  readonly failure: Failure | null;
  readonly loaded: boolean;
}): Connection => {
  if (state.live) {
    return 'live';
  }
  if (state.failure !== null) {
    return state.failure;
  }
  return state.loaded ? 'reconnecting' : 'connecting';
};

// Runs pushed over server-sent events, polled every 5 s whenever the stream is down.
// Without the token (401) it stops asking, and tries again when the window gets focus.
export const useRuns = (): RunsState => {
  const [runs, setRuns] = useState<readonly RunRecord[] | null>(null);
  const [receivedAt, setReceivedAt] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [closed, setClosed] = useState(false);
  const locked = failure === 'unauthorized';

  useEffect(() => {
    if (locked) {
      return undefined;
    }
    const source = new EventSource(EVENTS_URL);
    const onRuns = (event: MessageEvent<string>) => {
      setRuns(parseRunsEvent(event.data));
      setReceivedAt(Date.now());
      setLive(true);
      setFailure(null);
    };
    const onOpen = () => {
      setLive(true);
      setFailure(null);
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
  }, [attempt, locked]);

  useEffect(() => {
    if (!closed || locked) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setClosed(false);
      setAttempt((count) => count + 1);
    }, RETRY_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [closed, locked]);

  useEffect(() => {
    if (live || locked) {
      return undefined;
    }
    const controller = new AbortController();
    const poll = () => {
      fetchRuns(controller.signal).then(
        (fresh) => {
          setRuns(fresh);
          setReceivedAt(Date.now());
          setFailure(null);
        },
        (error: unknown) => {
          if (!controller.signal.aborted) {
            setFailure(classifyFailure(error));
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
  }, [live, locked, attempt]);

  useEffect(() => {
    if (!locked) {
      return undefined;
    }
    const retry = () => {
      setFailure(null);
      setClosed(false);
      setAttempt((count) => count + 1);
    };
    window.addEventListener('focus', retry);
    return () => {
      window.removeEventListener('focus', retry);
    };
  }, [locked]);

  return {
    runs,
    connection: connectionOf({ live, failure, loaded: runs !== null }),
    receivedAt,
  };
};
