import type { Permission } from '@/hooks/use-notification-settings';

// Why notifications can't turn on, or null when they can.
export const permissionHint = (permission: Permission): string | null => {
  if (permission === 'denied') {
    return 'Blocked for this page: allow notifications in the browser’s site settings.';
  }
  return permission === 'unsupported' ? 'This browser can’t show notifications.' : null;
};
