import { usePalette } from '@/hooks/use-palette';
import { pinnedMode } from '@/lib/palettes';
import { THEME_PREFERENCES, type ThemePreference } from '@/lib/theme';

import { ChoiceField, SettingsGroup } from './settings-controls';
import { ThemeGrid } from './theme-grid';

const MODE_LABELS: Readonly<Record<ThemePreference, string>> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

interface SettingsAppearanceProps {
  readonly preference: ThemePreference;
  readonly setPreference: (preference: ThemePreference) => void;
}

export const SettingsAppearance = ({ preference, setPreference }: SettingsAppearanceProps) => {
  const { palette, setPalette } = usePalette();
  const pinned = pinnedMode(palette);
  return (
    <SettingsGroup title="Appearance">
      <ChoiceField
        legend="Mode"
        value={preference}
        choices={THEME_PREFERENCES.map((value) => ({ value, label: MODE_LABELS[value] }))}
        onChange={setPreference}
      />
      {pinned === null ? null : (
        <p className="text-sm text-muted-foreground">
          This palette is {pinned} only, so it ignores the mode.
        </p>
      )}
      <ThemeGrid palette={palette} onChange={setPalette} />
    </SettingsGroup>
  );
};
