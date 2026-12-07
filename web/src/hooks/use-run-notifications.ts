import { useEffect, useEffectEvent, useRef } from 'react';

import { playChime } from '@/lib/chime';
import { faviconHref } from '@/lib/favicon';
import { coalesce, diffRuns, kindsOf, type RunEvent, type RunNotification } from '@/lib/notify';
import type { RunRecord } from '@/lib/types';

import type { NotificationSettings } from './use-notification-settings';

// Runs that end within this window of each other are told together.
const GATHER_MS = 2000;
const CHIME_GAP_MS = 5000;

export const useRunNotifications = (options: {
  readonly runs: readonly RunRecord[] | null;
  readonly settings: NotificationSettings;
  readonly onOpen: (id: string) => void;
}): void => {
  const { runs, settings, onOpen } = options;
  const previousRef = useRef<readonly RunRecord[] | null>(null);
  const pendingRef = useRef<readonly RunEvent[]>([]);
  const timerRef = useRef(0);
  const chimedAtRef = useRef(0);

  const show = useEffectEvent((notification: RunNotification) => {
    const shown = new Notification(notification.title, {
      body: notification.body,
      tag: notification.tag,
      icon: faviconHref(false),
    });
    shown.addEventListener('click', () => {
      window.focus();
      if (notification.runId !== null) {
        onOpen(notification.runId);
      }
      shown.close();
    });
  });

  const chime = useEffectEvent((notifications: readonly RunNotification[]) => {
    const context = settings.audio();
    const now = Date.now();
    if (!settings.soundOn || context === null || now - chimedAtRef.current < CHIME_GAP_MS) {
      return;
    }
    const attention = notifications.some((notification) => notification.attention);
    const batch = notifications.some((notification) => notification.runId === null);
    if (attention || batch) {
      chimedAtRef.current = now;
      playChime(context, attention ? 'attention' : 'batch');
    }
  });

  const flush = useEffectEvent(() => {
    timerRef.current = 0;
    const notifications = coalesce({ events: pendingRef.current, runs: previousRef.current ?? [] });
    pendingRef.current = [];
    const wanted = { attention: settings.attentionOn, batches: settings.batchesOn };
    notifications
      .filter((notification) => kindsOf(notification).some((kind) => wanted[kind]))
      .forEach(show);
    chime(notifications);
  });

  useEffect(() => {
    if (runs === null) {
      return;
    }
    const events = diffRuns({ previous: previousRef.current, next: runs });
    previousRef.current = runs;
    if (events.length === 0) {
      return;
    }
    pendingRef.current = [...pendingRef.current, ...events];
    if (timerRef.current === 0) {
      timerRef.current = window.setTimeout(flush, GATHER_MS);
    }
  }, [runs]);

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
    },
    [],
  );
};
