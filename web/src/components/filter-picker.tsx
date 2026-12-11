import { ChevronDownIcon } from 'lucide-react';
import { useId } from 'react';

import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

interface Option {
  readonly value: string;
  readonly label: string;
}

const ALL = '';

interface FilterPickerProps {
  readonly label: string;
  readonly all: string;
  readonly options: readonly Option[];
  readonly value: string | null;
  readonly onPick: (value: string | null) => void;
}

// A compact pill over a native select, so the phone opens its own picker.
export const FilterPicker = ({ label, all, options, value, onPick }: FilterPickerProps) => {
  const id = useId();
  if (options.length < 2) {
    return null;
  }
  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ALL}
        className={cn(
          TAP,
          'w-full appearance-none truncate rounded-full border bg-surface py-2 pr-9 pl-4 text-sm',
          value === null ? 'text-muted-foreground' : 'border-primary text-foreground',
        )}
        onChange={(event) => {
          onPick(event.target.value === ALL ? null : event.target.value);
        }}
      >
        <option value={ALL}>{all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
};
