import { COST_LABEL, formatCost } from '#/shared';

import type { Report } from './types.ts';

const section = ({
  name,
  empty,
  lines,
}: {
  name: string;
  empty: string;
  lines: readonly string[];
}): readonly string[] =>
  lines.length === 0
    ? [`${name}: ${empty}`]
    : [`${name} (${lines.length})`, ...lines.map((line) => `- ${line}`)];

// Short enough for a phone screen: one line per item, what needs you first.
export const formatReport = (report: Report): string => {
  const { merged, reverted, firstTry, costUsd } = report;
  return [
    ...section({ name: 'Needs you', empty: 'nothing', lines: report.needsYou }),
    ...section({
      name: 'Merged',
      empty: 'nothing',
      lines: merged.map(({ title, url }) => (url === null ? title : `${title} ${url}`)),
    }),
    ...(reverted.length === 0
      ? []
      : section({
          name: 'Reverted',
          empty: 'nothing',
          lines: reverted.map(({ title, url, reason }) => `${title}: ${reason} ${url}`),
        })),
    ...section({ name: 'Flaky tests', empty: 'none', lines: report.flaky }),
    costUsd === null ? 'Cost: unknown' : `Cost: ${formatCost(costUsd)} (${COST_LABEL})`,
    firstTry.merged === 0
      ? 'First try: no merges'
      : `First try: ${Math.round((firstTry.firstTry / firstTry.merged) * 100)}% (${firstTry.firstTry} of ${firstTry.merged})`,
  ].join('\n');
};
