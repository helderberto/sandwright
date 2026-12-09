import type { SummaryWindow } from '@/lib/summary-window';
import { tileValues } from '@/lib/tile-values';
import type { RunRecord } from '@/lib/types';

interface Tile {
  readonly label: string;
  readonly value: number | string;
  readonly detail: string;
}

const tilesFor = (values: ReturnType<typeof tileValues>): readonly Tile[] => [
  {
    label: 'Running now',
    value: values.running,
    detail: values.running === 1 ? '1 agent active' : `${values.running} agents active`,
  },
  { label: 'Runs started', value: values.started, detail: 'in this window' },
  { label: 'Need attention', value: values.attention, detail: 'failed or stopped' },
  { label: 'Success rate', value: values.successRate, detail: 'done of finished' },
  { label: 'First try', value: values.firstTryRate, detail: 'merged without a second pass' },
];

export const StatTiles = ({
  runs,
  window,
  now,
}: {
  readonly runs: readonly RunRecord[];
  readonly window: SummaryWindow;
  readonly now: number;
}) => (
  <section aria-label="Tiles" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
    {tilesFor(tileValues({ runs, window, now })).map((tile) => (
      <div
        key={tile.label}
        role="group"
        aria-label={tile.label}
        className="flex flex-col gap-1 rounded-xl border bg-surface p-4"
      >
        <span className="text-xs font-medium text-muted-foreground">{tile.label}</span>
        <span className="text-3xl leading-tight font-semibold tracking-tight tabular-nums">
          {tile.value}
        </span>
        <span className="text-xs text-muted-foreground">{tile.detail}</span>
      </div>
    ))}
  </section>
);
