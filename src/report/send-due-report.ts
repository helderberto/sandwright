import { isReportDue } from './report-due.ts';

interface SendDeps {
  readonly at: string;
  readonly now: Date;
  readonly readLastSent: () => Promise<string | null>;
  readonly writeLastSent: (at: string) => Promise<void>;
  readonly build: () => Promise<string>;
  readonly deliver: (report: string) => void;
}

// Records the send first: a crash between the two skips a report rather than sending it twice.
export const sendDueReport = async (deps: SendDeps): Promise<boolean> => {
  const { at, now } = deps;
  if (!isReportDue({ at, now, lastSentAt: await deps.readLastSent() })) {
    return false;
  }
  await deps.writeLastSent(now.toISOString());
  deps.deliver(await deps.build());
  return true;
};
