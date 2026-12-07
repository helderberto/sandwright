import { usePalette } from '@/hooks/use-palette';
import { PALETTES, paletteSwatch } from '@/lib/palettes';
import { THEME_PREFERENCES, type ThemePreference } from '@/lib/theme';

import { ChoiceField, SettingsGroup } from './settings-controls';

const MODE_LABELS: Readonly<Record<ThemePreference, string>> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

export const SettingsAppearance = ({
  preference,
  setPreference,
}: {
  readonly preference: ThemePreference;
  readonly setPreference: (preference: ThemePreference) => void;
}) => {
  const { palette, setPalette } = usePalette();
  return (
    <SettingsGroup title="Appearance">
      <ChoiceField
        legend="Mode"
        value={preference}
        choices={THEME_PREFERENCES.map((value) => ({ value, label: MODE_LABELS[value] }))}
        onChange={setPreference}
      />
      <ChoiceField
        legend="Palette"
        value={palette}
        choices={PALETTES.map((option) => ({
          value: option.id,
          label: (
            <>
              <span aria-hidden="true" className="flex">
                {paletteSwatch(option.id).map(({ role, colour }) => (
                  <span
                    key={role}
                    className="size-3 rounded-full ring-1 ring-border not-first:-ml-1"
                    style={{ backgroundColor: colour }}
                  />
                ))}
              </span>
              {option.name}
            </>
          ),
        }))}
        onChange={setPalette}
      />
    </SettingsGroup>
  );
};
