import { createRedact } from '#/shared';

// The last count lines of a log's tail. When the tail starts mid-file, its first line is cut.
// Masked: token shapes, and the secret values given.
export const logLines = ({
  text,
  count,
  partial,
  secrets = [],
}: {
  text: string;
  count: number;
  partial: boolean;
  secrets?: readonly string[];
}): readonly string[] => {
  const lines = text.split(/\r?\n/);
  const whole = partial ? lines.slice(1) : lines;
  const trimmed = whole.at(-1) === '' ? whole.slice(0, -1) : whole;
  return trimmed.slice(-count).map(createRedact(secrets));
};
