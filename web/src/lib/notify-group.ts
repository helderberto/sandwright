import type { RunNotification } from './notify';

const needsYou = (notification: RunNotification): boolean =>
  notification.attention && notification.runId !== null;

// Several runs needing you at once make one notice, opening triage mode, instead of one each.
export const groupAttention = (
  notifications: readonly RunNotification[],
): readonly RunNotification[] => {
  const runs = notifications.filter(needsYou);
  if (runs.length < 2) {
    return notifications;
  }
  return [
    {
      tag: 'attention',
      title: `${runs.length} runs need you`,
      body: runs.map((notification) => notification.title).join(' · '),
      runId: null,
      attention: true,
      step: null,
      triage: true,
    },
    ...notifications.filter((notification) => !needsYou(notification)),
  ];
};
