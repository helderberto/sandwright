import { redact } from '#/shared';

// The last count lines of a log's tail. When the tail starts mid-file, its first line is cut.
export const logLines = ({
  text,
  count,
  partial,
}: {
  text: string;
  count: number;
  partial: boolean;
}): readonly string[] => {
  const lines = text.split(/\r?\n/);
  const whole = partial ? lines.slice(1) : lines;
  const trimmed = whole.at(-1) === '' ? whole.slice(0, -1) : whole;
  return trimmed.slice(-count).map(redact);
};
