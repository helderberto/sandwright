import type { Report } from './types.ts';

// Each channel stands alone: a phone out of reach or GitHub down must not stop the others.
export const deliverReport = async ({
  report,
  channels,
}: {
  report: Report;
  channels: readonly ((report: Report) => Promise<void>)[];
}) => {
  await Promise.allSettled(channels.map(async (channel) => channel(report)));
};
