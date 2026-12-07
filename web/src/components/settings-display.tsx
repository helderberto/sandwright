import type { Display } from '@/hooks/use-display-settings';

import { ChoiceField, SettingsGroup, SwitchField } from './settings-controls';

export const SettingsDisplay = ({ display, changeDisplay }: Display) => (
  <SettingsGroup title="Display">
    <ChoiceField
      legend="Density"
      value={display.density}
      choices={[
        { value: 'comfortable', label: 'Comfortable' },
        { value: 'compact', label: 'Compact' },
      ]}
      onChange={(density) => {
        changeDisplay({ density });
      }}
    />
    <ChoiceField
      legend="Times"
      value={display.times}
      choices={[
        { value: 'relative', label: 'Relative' },
        { value: 'absolute', label: 'Absolute' },
      ]}
      onChange={(times) => {
        changeDisplay({ times });
      }}
    />
    <SwitchField
      label="Start finished batches collapsed"
      checked={display.collapseFinished}
      onChange={(collapseFinished) => {
        changeDisplay({ collapseFinished });
      }}
    />
  </SettingsGroup>
);
