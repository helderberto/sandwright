import type { AccessEvent } from '#/access-log';
import type { DashboardOptions } from './types.ts';

export type AccessNote = Omit<AccessEvent, 'at' | 'peer' | 'login'> & {
  readonly login?: string | null;
};

export type LogAccess = (note: AccessNote) => void;

// Stamps a note with the time and the peer address, and hands it to the log. Nothing else of the request.
export const accessLogger =
  ({
    options,
    now,
    peer,
  }: {
    options: Pick<DashboardOptions, 'accessLog'>;
    now: () => number;
    peer: string | undefined;
  }): LogAccess =>
  ({ login, ...note }) =>
    options.accessLog?.({
      ...note,
      at: new Date(now()).toISOString(),
      ...(login === null || login === undefined ? {} : { login }),
      ...(peer === undefined ? {} : { peer }),
    });
