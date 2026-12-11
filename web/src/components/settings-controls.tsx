import { useId, type ReactNode } from 'react';

import { Switch } from '@/components/ui/switch';

interface SettingsGroupProps {
  readonly title: string;
  readonly children: ReactNode;
}

export const SettingsGroup = ({ title, children }: SettingsGroupProps) => {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-xl border bg-surface p-4 sm:p-5"
    >
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
};

export interface Choice<T extends string> {
  readonly value: T;
  readonly label: ReactNode;
}

interface ChoiceFieldProps<T extends string> {
  readonly legend: string;
  readonly value: T;
  readonly choices: readonly Choice<T>[];
  readonly onChange: (value: T) => void;
}

// Native radios: arrow keys move between them, and each reads as its label.
export const ChoiceField = <T extends string>({
  legend,
  value,
  choices,
  onChange,
}: ChoiceFieldProps<T>) => {
  const groupId = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-checked:border-foreground has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
          >
            <input
              type="radio"
              name={groupId}
              className="accent-foreground"
              checked={choice.value === value}
              onChange={() => {
                onChange(choice.value);
              }}
            />
            {choice.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

interface SwitchFieldProps {
  readonly label: string;
  readonly checked: boolean;
  readonly disabled?: boolean;
  readonly onChange: (checked: boolean) => void;
}

export const SwitchField = ({ label, checked, disabled = false, onChange }: SwitchFieldProps) => {
  const id = useId();
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
};
