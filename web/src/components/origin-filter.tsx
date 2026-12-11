import { RUN_ORIGINS, type RunOrigin } from '#/shared';
import { ChevronDownIcon } from 'lucide-react';

import { isRunOrigin, originLabel } from '@/lib/origins';

interface OriginFilterProps {
  readonly value: RunOrigin | null;
  readonly onChange: (origin: RunOrigin | null) => void;
}

export const OriginFilter = ({ value, onChange }: OriginFilterProps) => (
  <label className="flex items-center gap-2 text-sm font-medium">
    Origin
    <span className="relative block min-w-0 flex-1 sm:w-36 sm:flex-none">
      <select
        name="origin"
        value={value ?? ''}
        className="h-9 w-full min-w-0 appearance-none truncate rounded-md border border-input bg-surface py-1 pr-8 pl-3 text-sm font-normal shadow-xs transition-[border-color,box-shadow] duration-150 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 focus-visible:outline-none"
        onChange={(event) => {
          onChange(isRunOrigin(event.target.value) ? event.target.value : null);
        }}
      >
        <option value="">All origins</option>
        {RUN_ORIGINS.map((origin) => (
          <option key={origin} value={origin}>
            {originLabel(origin)}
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
