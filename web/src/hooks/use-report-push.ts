import { useCallback, useEffect, useState } from 'react';

import { readCsrfToken } from '@/lib/run-actions';
import {
  disableReportPush,
  enableReportPush,
  readReportPush,
  type PushRegistration,
  type ReportPushState,
} from '@/lib/report-push';

export interface ReportPush {
  // False where the browser has no push, such as plain HTTP off localhost.
  readonly supported: boolean;
  readonly state: ReportPushState | 'working';
  readonly setOn: (on: boolean) => void;
}

const isSupported = (): boolean => 'serviceWorker' in navigator && 'PushManager' in window;

const ready = async (): Promise<PushRegistration> =>
  (await navigator.serviceWorker.ready) as unknown as PushRegistration;

// Whether this browser gets the morning report as a push, and the switch for it.
export const useReportPush = (): ReportPush => {
  const supported = isSupported();
  const [state, setState] = useState<ReportPush['state']>('off');

  useEffect(() => {
    if (!supported) {
      return;
    }
    ready()
      .then(readReportPush)
      .then(setState, () => undefined);
  }, [supported]);

  const setOn = useCallback((on: boolean) => {
    setState('working');
    const token = readCsrfToken();
    ready()
      .then(async (registration) =>
        on ? enableReportPush({ registration, token }) : disableReportPush({ registration, token }),
      )
      .then(setState, () => {
        setState('failed');
      });
  }, []);

  return { supported, state, setOn };
};
