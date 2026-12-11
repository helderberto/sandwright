import type { Display } from '@/hooks/use-display-settings';
import type { PageSizeSetting } from '@/hooks/use-run-pages';
import { PAGE_SIZES, parsePageSize } from '@/lib/page-runs';

import { ChoiceField, SettingsGroup, SwitchField } from './settings-controls';

interface SettingsDisplayProps extends Display {
  readonly pageSize: PageSizeSetting;
}

export const SettingsDisplay = ({ display, changeDisplay, pageSize }: SettingsDisplayProps) => (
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
      legend="Page width"
      value={display.width}
      choices={[
        { value: 'wide', label: 'Wide' },
        { value: 'compact', label: 'Compact' },
      ]}
      onChange={(width) => {
        changeDisplay({ width });
      }}
    />
    <ChoiceField
      legend="Text size"
      value={display.textSize}
      choices={[
        { value: 'small', label: 'Small' },
        { value: 'default', label: 'Default' },
        { value: 'large', label: 'Large' },
      ]}
      onChange={(textSize) => {
        changeDisplay({ textSize });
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
    <ChoiceField
      legend="Runs per page"
      value={String(pageSize.size)}
      choices={PAGE_SIZES.map((size) => ({ value: String(size), label: size }))}
      onChange={(value) => {
        pageSize.setSize(parsePageSize(value));
      }}
    />
    <SwitchField
      label="Show times in UTC"
      checked={display.utc}
      onChange={(utc) => {
        changeDisplay({ utc });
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
