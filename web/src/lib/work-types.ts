import type { RunWork } from '#/dashboard';

export type { RunWork } from '#/dashboard';

export interface WorkPayload {
  readonly work: RunWork | null;
}
