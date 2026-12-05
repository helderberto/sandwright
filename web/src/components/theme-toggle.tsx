import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/hooks/use-theme';
import { parsePreference, THEME_PREFERENCES, type ThemePreference } from '@/lib/theme';

const OPTIONS: Readonly<
  Record<ThemePreference, { readonly label: string; readonly icon: LucideIcon }>
> = {
  system: { label: 'System', icon: MonitorIcon },
  light: { label: 'Light', icon: SunIcon },
  dark: { label: 'Dark', icon: MoonIcon },
};

export const ThemeToggle = () => {
  const { preference, setPreference } = useTheme();
  const Current = OPTIONS[preference].icon;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="shell" size="icon" aria-label={`Appearance: ${OPTIONS[preference].label}`}>
          <Current />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={preference}
          onValueChange={(value) => {
            setPreference(parsePreference(value));
          }}
        >
          {THEME_PREFERENCES.map((option) => {
            const Icon = OPTIONS[option].icon;
            return (
              <DropdownMenuRadioItem key={option} value={option}>
                <Icon />
                {OPTIONS[option].label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
