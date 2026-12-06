import { readRunRecords } from '#/run-state';
import { formatStatus } from './format-status.ts';

// Reads only: the view never changes run state.
export const readStatus = async ({
  dir,
  now,
  width,
  color,
}: {
  dir: string;
  now: Date;
  width: number;
  color: boolean;
}) => formatStatus({ records: await readRunRecords({ dir }), now, width, color });
