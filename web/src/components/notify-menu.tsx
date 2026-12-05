import { BellIcon, BellOffIcon, Volume2Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { NotificationSettings } from '@/hooks/use-notification-settings';

import { permissionHint } from './notify-hint';

export const NotifyMenu = ({ settings }: { readonly settings: NotificationSettings }) => {
  const hint = permissionHint(settings.permission);
  const Icon = settings.notificationsOn ? BellIcon : BellOffIcon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="shell"
          size="icon"
          aria-label={`Notifications: ${settings.notificationsOn ? 'on' : 'off'}`}
          aria-keyshortcuts="n"
        >
          <Icon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        <DropdownMenuCheckboxItem
          checked={settings.notificationsOn}
          disabled={hint !== null}
          onSelect={(event) => {
            event.preventDefault();
          }}
          onCheckedChange={(on) => {
            if (on) {
              settings.enable();
            } else {
              settings.disable();
            }
          }}
        >
          <BellIcon />
          When runs finish or need attention
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={settings.soundOn}
          onSelect={(event) => {
            event.preventDefault();
          }}
          onCheckedChange={settings.setSound}
        >
          <Volume2Icon />
          Chime when a run needs attention
        </DropdownMenuCheckboxItem>
        {hint === null ? null : (
          <>
            <DropdownMenuSeparator />
            <p className="px-2 py-1.5 text-xs text-pretty text-muted-foreground">{hint}</p>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
