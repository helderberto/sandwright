import { STRINGS } from '@/strings';
import { type Theme } from '@/theme/theme-script';
import { MoonIcon, SunIcon, SystemIcon } from './icons';

const OPTIONS: readonly {
  readonly value: Theme;
  readonly label: string;
  readonly icon: () => React.JSX.Element;
}[] = [
  { value: 'system', label: STRINGS.system, icon: SystemIcon },
  { value: 'light', label: STRINGS.light, icon: SunIcon },
  { value: 'dark', label: STRINGS.dark, icon: MoonIcon },
];

export function Appearance() {
  return (
    <div className="seg" role="radiogroup" aria-label={STRINGS.appearance} data-appearance>
      <span className="seg__ind" aria-hidden="true" />
      {OPTIONS.map(({ value, label, icon: Glyph }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={value === 'system'}
          aria-label={label}
          title={label}
          data-theme-choice={value}
        >
          <Glyph />
        </button>
      ))}
    </div>
  );
}
