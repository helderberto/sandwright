import { SUMMARY_WINDOWS, type SummaryWindow } from '@/lib/summary-window';
import { cn } from '@/lib/utils';

const LABELS: Readonly<Record<SummaryWindow, string>> = {
  '1h': '1h',
  '24h': '24h',
  '7d': '7d',
  all: 'All',
};

interface SummaryWindowPickerProps {
  readonly value: SummaryWindow;
  readonly onChange: (value: SummaryWindow) => void;
}

export const SummaryWindowPicker = ({ value, onChange }: SummaryWindowPickerProps) => (
  <div
    role="group"
    aria-label="Summary window"
    className="inline-flex rounded-md border bg-surface p-0.5 shadow-xs"
  >
    {SUMMARY_WINDOWS.map((option) => (
      <button
        key={option}
        type="button"
        aria-pressed={option === value}
        className={cn(
          'h-7 rounded-sm px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40',
          option === value && 'bg-accent text-foreground',
        )}
        onClick={() => {
          onChange(option);
        }}
      >
        {LABELS[option]}
      </button>
    ))}
  </div>
);
