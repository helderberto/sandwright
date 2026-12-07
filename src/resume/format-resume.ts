import type { ResumePlan } from './types.ts';

const UNITS = [
  ['d', 24 * 60 * 60_000],
  ['h', 60 * 60_000],
  ['m', 60_000],
  ['s', 1000],
] as const;

// The two largest units: a gap reads at a glance.
export const formatGap = (ms: number) => {
  const first = UNITS.findIndex(([, size]) => ms >= size);
  const units = UNITS.slice(first === -1 ? UNITS.length - 1 : first).slice(0, 2);
  return units
    .map(([unit, size], i) => {
      const above = i === 0 ? Infinity : (units[i - 1]?.[1] ?? Infinity);
      return `${Math.floor((ms % above) / size)}${unit}`;
    })
    .join(' ');
};

export const hasWork = (plan: ResumePlan) =>
  plan.continue.length + plan.start.length + plan.publish.length > 0 || plan.watch;

const lines = (plan: ResumePlan) => [
  `batch ${plan.batch.id}  stopped ${formatGap(plan.gapMs)} ago without finishing`,
  ...plan.continue.map(({ id }) => `  continue  ${id}`),
  ...plan.start.map(({ id }) => `  start     ${id}`),
  ...plan.publish.map(({ id }) => `  publish   ${id}`),
  ...(plan.watch ? [`  watch     sandwright ${plan.batch.argv.join(' ')}`] : []),
  ...plan.left.map(({ runId, reason }) => `  leave     ${runId}: ${reason}`),
];

export const formatResume = (plans: readonly ResumePlan[]): readonly string[] => {
  const shown = plans.filter(hasWork);
  return shown.length === 0 ? ['Nothing to resume.'] : shown.flatMap(lines);
};
