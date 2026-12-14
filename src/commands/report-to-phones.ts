import type { PushMessage } from '#/push';
import type { Report } from '#/report';
import { pushToPhones } from './push-to-phones.ts';

// Counts only: the push service carries it, so it names no run, branch or title.
export const pushMessage = (report: Report): PushMessage => ({
  title: 'Morning report',
  body: [
    report.needsYou.length === 0 ? 'Nothing needs you' : `${report.needsYou.length} need you`,
    `${report.merged.length} merged`,
    ...(report.reverted.length === 0 ? [] : [`${report.reverted.length} reverted`]),
  ].join(', '),
  url: '/',
});

// Tapping the push opens Needs you, with its Since yesterday strip.
export const reportToPhones = (report: Report) => pushToPhones(pushMessage(report));
