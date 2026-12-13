import { TRIAGE_URL } from '@/sw/notification-click';

import { faviconHref } from './favicon';
import type { RunNotification } from './notify';
import { QUICK_LABELS } from './quick-actions';

export const runUrl = (runId: string | null): string =>
  runId === null ? '/' : `/?run=${encodeURIComponent(runId)}`;

interface Action {
  readonly action: string;
  readonly title: string;
}

const targetOf = (notification: RunNotification): string =>
  notification.triage ? TRIAGE_URL : runUrl(notification.runId);

const actionsOf = (notification: RunNotification): readonly Action[] => {
  if (notification.triage) {
    return [{ action: 'open', title: 'Triage' }];
  }
  return notification.step === null
    ? []
    : [
        { action: notification.step, title: QUICK_LABELS[notification.step] },
        { action: 'open', title: 'Open' },
      ];
};

// Chrome and Edge offer action buttons; Safari and Firefox name no maxActions.
const supportsActions = (): boolean =>
  ((Notification as { readonly maxActions?: number }).maxActions ?? 0) > 0;

const showFromWorker = ({
  notification,
  options,
}: {
  readonly notification: RunNotification;
  readonly options: Readonly<Record<string, unknown>>;
}): void => {
  void navigator.serviceWorker?.ready.then(async (registration) =>
    registration.showNotification(notification.title, {
      ...options,
      data: { url: targetOf(notification), runId: notification.runId, step: notification.step },
    }),
  );
};

// Only a service worker notification carries actions. An installed app on Android refuses
// `new Notification` too, so its notifications always come from the worker.
export const showNotification = ({
  notification,
  onOpen,
}: {
  readonly notification: RunNotification;
  readonly onOpen: (url: string) => void;
}): void => {
  const options = {
    body: notification.body,
    tag: notification.tag,
    icon: faviconHref(false),
  };
  const actions = actionsOf(notification);
  if (actions.length > 0 && supportsActions() && navigator.serviceWorker !== undefined) {
    showFromWorker({ notification, options: { ...options, actions } });
    return;
  }
  try {
    const shown = new Notification(notification.title, options);
    shown.addEventListener('click', () => {
      window.focus();
      if (notification.runId !== null || notification.triage) {
        onOpen(targetOf(notification));
      }
      shown.close();
    });
  } catch {
    showFromWorker({ notification, options });
  }
};
