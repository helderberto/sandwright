import { useEffect, useEffectEvent } from 'react';

import { parseStepMessage, TRIAGE_PARAM } from '@/sw/notification-click';

import { navigate, runPagePath } from './use-page';
import type { QuickActs } from './use-quick-acts';

// A notification action's step, taken as a tap on the run's card. A page that can't write opens
// the run instead.
export const useNotificationSteps = (quick: QuickActs | null): void => {
  const step = useEffectEvent((event: MessageEvent) => {
    const message = parseStepMessage(event.data);
    if (message === null) {
      return;
    }
    if (quick === null) {
      navigate(runPagePath(message.runId));
      return;
    }
    void quick.act({ action: message.step, id: message.runId });
  });

  useEffect(() => {
    // Undefined off localhost without HTTPS, where browsers offer no service worker.
    const worker: ServiceWorkerContainer | undefined = navigator.serviceWorker;
    worker?.addEventListener('message', step);
    return () => {
      worker?.removeEventListener('message', step);
    };
  }, []);
};

// Strips the triage link from the URL, so a reload or Back doesn't open triage again.
const takeTriageLink = (): boolean => {
  const params = new URLSearchParams(window.location.search);
  if (params.get(TRIAGE_PARAM) === null) {
    return false;
  }
  const kept = new URLSearchParams([...params].filter(([key]) => key !== TRIAGE_PARAM));
  const query = kept.size === 0 ? '' : `?${kept.toString()}`;
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${query}${window.location.hash}`,
  );
  return true;
};

// The grouped notification's link opens triage mode, on load or as the page navigates to it.
export const useTriageLink = (onTriage: () => void): void => {
  const triage = useEffectEvent(() => {
    if (takeTriageLink()) {
      onTriage();
    }
  });

  useEffect(() => {
    triage();
    window.addEventListener('popstate', triage);
    return () => {
      window.removeEventListener('popstate', triage);
    };
  }, []);
};
