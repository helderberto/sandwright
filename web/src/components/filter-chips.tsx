import { Button } from '@/components/ui/button';
import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

interface Option {
  readonly value: string;
  readonly label: string;
}

// A row of chips that narrows a phone list to one value, scrolled sideways when it runs long.
export const FilterChips = ({
  label,
  all,
  options,
  value,
  onPick,
}: {
  readonly label: string;
  readonly all: string;
  readonly options: readonly Option[];
  readonly value: string | null;
  readonly onPick: (value: string | null) => void;
}) =>
  options.length < 2 ? null : (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {[{ value: null, label: all }, ...options].map((option) => (
        <Button
          key={option.value ?? ''}
          variant={option.value === value ? 'default' : 'outline'}
          size="sm"
          aria-pressed={option.value === value}
          className={cn(TAP, 'shrink-0 rounded-full')}
          onClick={() => {
            onPick(option.value);
          }}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
