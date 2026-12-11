import { useId, type ReactNode } from 'react';
import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { usePalette } from '@/hooks/use-palette';
import { PALETTES, paletteSwatch, parsePalette } from '@/lib/palettes';
import { parsePreference, THEME_PREFERENCES, type ThemePreference } from '@/lib/theme';

const OPTIONS: Readonly<
  Record<ThemePreference, { readonly label: string; readonly icon: LucideIcon }>
> = {
  system: { label: 'System', icon: MonitorIcon },
  light: { label: 'Light', icon: SunIcon },
  dark: { label: 'Dark', icon: MoonIcon },
};

interface ThemeToggleProps {
  readonly preference: ThemePreference;
  readonly setPreference: (preference: ThemePreference) => void;
  readonly children?: ReactNode;
}

export const ThemeToggle = ({ preference, setPreference, children }: ThemeToggleProps) => {
  const Current = OPTIONS[preference].icon;
  const { palette, setPalette } = usePalette();
  const paletteLabelId = useId();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="shell"
          size="icon"
          aria-label={`Appearance: ${OPTIONS[preference].label}`}
          aria-keyshortcuts="t"
        >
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
        <DropdownMenuSeparator />
        <DropdownMenuLabel id={paletteLabelId}>Palette</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          className="max-h-64 overflow-y-auto"
          aria-labelledby={paletteLabelId}
          value={palette}
          onValueChange={(value) => {
            setPalette(parsePalette(value));
          }}
        >
          {PALETTES.map((option) => (
            <DropdownMenuRadioItem key={option.id} value={option.id}>
              <span data-testid="swatch" aria-hidden="true" className="flex">
                {paletteSwatch(option.id).map(({ role, colour }) => (
                  <span
                    key={role}
                    className="size-2.5 rounded-full ring-1 ring-border not-first:-ml-1"
                    style={{ backgroundColor: colour }}
                  />
                ))}
              </span>
              {option.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {children === undefined ? null : (
          <>
            <DropdownMenuSeparator />
            {children}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
