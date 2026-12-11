import { BellRingIcon, XIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { NotificationSettings } from '@/hooks/use-notification-settings';

import { permissionHint } from './notify-hint';

interface NotifyPromptProps {
  readonly settings: NotificationSettings;
}

// Opt-in only: permission is asked for from the button's click, never on load.
export const NotifyPrompt = ({ settings }: NotifyPromptProps) => {
  if (settings.notificationsOn || settings.promptDismissed) {
    return null;
  }
  const hint = permissionHint(settings.permission);
  return (
    <aside
      aria-label="Notifications"
      className="flex items-center gap-3 rounded-xl border bg-surface py-2.5 pr-2.5 pl-4 text-sm animate-in fade-in-0 slide-in-from-top-1 duration-300"
    >
      <BellRingIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-pretty">
        Get notified when runs finish or need attention
        {hint === null ? null : <span className="block text-xs text-muted-foreground">{hint}</span>}
      </p>
      {hint === null ? (
        <Button size="sm" onClick={settings.enable}>
          Turn on
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground"
        aria-label="Dismiss"
        onClick={settings.dismissPrompt}
      >
        <XIcon />
      </Button>
    </aside>
  );
};
