interface InsightMeterProps {
  readonly rate: number | null;
}

// A bar beside the percent it draws: the text carries the number, so colour is never alone.
export const InsightMeter = ({ rate }: InsightMeterProps) =>
  rate === null ? null : (
    <span aria-hidden="true" className="block h-1.5 w-12 overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full bg-primary" style={{ width: `${rate * 100}%` }} />
    </span>
  );
