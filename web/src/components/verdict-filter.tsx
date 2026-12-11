import { ChevronDownIcon } from 'lucide-react';

import { REVIEW_LABELS, REVIEW_STATES, type ReviewState } from '#/run-view';

const isReviewState = (value: string): value is ReviewState =>
  REVIEW_STATES.some((state) => state === value);

interface VerdictFilterProps {
  readonly value: ReviewState | null;
  readonly onChange: (verdict: ReviewState | null) => void;
}

// The same dropdown as the project filter.
export const VerdictFilter = ({ value, onChange }: VerdictFilterProps) => (
  <label className="flex items-center gap-2 text-sm font-medium">
    Verdict
    <span className="relative block min-w-0 flex-1 sm:w-44 sm:flex-none">
      <select
        name="verdict"
        value={value ?? ''}
        className="h-9 w-full min-w-0 appearance-none truncate rounded-md border border-input bg-surface py-1 pr-8 pl-3 text-sm font-normal shadow-xs transition-[border-color,box-shadow] duration-150 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:outline-none"
        onChange={(event) => {
          onChange(isReviewState(event.target.value) ? event.target.value : null);
        }}
      >
        <option value="">All verdicts</option>
        {REVIEW_STATES.map((state) => (
          <option key={state} value={state}>
            {REVIEW_LABELS[state]}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </span>
  </label>
);
