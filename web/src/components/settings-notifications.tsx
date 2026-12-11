import type { NotificationSettings } from '@/hooks/use-notification-settings';

import { permissionHint } from './notify-hint';
import { SettingsGroup, SwitchField } from './settings-controls';
import { SettingsReportPush } from './settings-report-push';

interface SettingsNotificationsProps {
  readonly settings: NotificationSettings;
}

export const SettingsNotifications = ({ settings }: SettingsNotificationsProps) => {
  const hint = permissionHint(settings.permission);
  return (
    <SettingsGroup title="Notifications">
      <p className="text-sm text-pretty text-muted-foreground">
        The browser asks for permission when you turn the first one on. Over <code>--lan</code>,
        most browsers allow notifications only on HTTPS, so they may stay off on your phone.
      </p>
      <SwitchField
        label="When a run needs attention"
        checked={settings.attentionOn}
        disabled={hint !== null}
        onChange={(on) => {
          settings.setKind('attention', on);
        }}
      />
      <SwitchField
        label="When runs finish or a batch ends"
        checked={settings.batchesOn}
        disabled={hint !== null}
        onChange={(on) => {
          settings.setKind('batches', on);
        }}
      />
      <SwitchField
        label="Play a chime for attention"
        checked={settings.soundOn}
        onChange={settings.setSound}
      />
      <SettingsReportPush />
      {hint === null ? null : <p className="text-xs text-pretty text-muted-foreground">{hint}</p>}
    </SettingsGroup>
  );
};
