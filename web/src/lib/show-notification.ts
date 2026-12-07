import { faviconHref } from './favicon';
import type { RunNotification } from './notify';

export const runUrl = (runId: string | null): string =>
  runId === null ? '/' : `/?run=${encodeURIComponent(runId)}`;

// An installed app on Android refuses `new Notification`; only its service worker may show one.
export const showNotification = ({
  notification,
  onOpen,
}: {
  readonly notification: RunNotification;
  readonly onOpen: (id: string) => void;
}): void => {
  const options = {
    body: notification.body,
    tag: notification.tag,
    icon: faviconHref(false),
  };
  try {
    const shown = new Notification(notification.title, options);
    shown.addEventListener('click', () => {
      window.focus();
      if (notification.runId !== null) {
        onOpen(notification.runId);
      }
      shown.close();
    });
  } catch {
    void navigator.serviceWorker?.ready.then(async (registration) =>
      registration.showNotification(notification.title, {
        ...options,
        data: { url: runUrl(notification.runId) },
      }),
    );
  }
};
