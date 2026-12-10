import { isReportDue } from './report-due.ts';

interface SendDeps<T> {
  readonly at: string;
  readonly now: Date;
  readonly readLastSent: () => Promise<string | null>;
  readonly writeLastSent: (at: string) => Promise<void>;
  readonly build: () => Promise<T>;
  readonly deliver: (report: T) => void | Promise<void>;
}

// Records the send first: a crash between the two skips a report rather than sending it twice.
export const sendDueReport = async <T>(deps: SendDeps<T>): Promise<boolean> => {
  const { at, now } = deps;
  if (!isReportDue({ at, now, lastSentAt: await deps.readLastSent() })) {
    return false;
  }
  await deps.writeLastSent(now.toISOString());
  await deps.deliver(await deps.build());
  return true;
};
