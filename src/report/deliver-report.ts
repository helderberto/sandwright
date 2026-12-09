import type { Report } from './types.ts';

// Each channel stands alone: a phone out of reach or GitHub down must not stop the others.
export const deliverReport = async ({
  report,
  keep,
  channels,
}: {
  report: Report;
  // Keeps the report for the dashboard. Runs first: headless, nothing else may reach anyone.
  keep: (report: Report) => Promise<void>;
  channels: readonly ((report: Report) => Promise<void>)[];
}) => {
  await keep(report).catch(() => undefined);
  await Promise.allSettled(channels.map(async (channel) => channel(report)));
};
