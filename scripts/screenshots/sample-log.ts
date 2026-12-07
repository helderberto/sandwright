import type { RunRecord } from '#/shared';

const firstPass = (run: RunRecord) => [
  `--- Run started: ${run.name} ---`,
  'Iteration 1/10',
  `I'll start by reading issue #${run.issue?.number ?? ''} and the code it touches.`,
  'Bash(grep -rn "total" src/cart)',
  'The total is rounded on each line, then summed. I will round once, on the order.',
  'Bash(npm test -- src/cart)',
];

const checks = [
  'sandwright: check: npm run lint',
  'sandwright: exit 0: npm run lint',
  'sandwright: check: npm test',
  'FAIL src/cart/total.test.ts > rounds the order total once',
  'sandwright: exit 1: npm test',
];

const secondPass = [
  'Iteration 2/10',
  'The test expects 19.99, not 20.00. The discount must apply before rounding.',
  'Bash(npm test -- src/cart/total.test.ts)',
  'Fixed: the discount applies first, then the order total rounds once.',
  'sandwright: check: npm run lint',
  'sandwright: exit 0: npm run lint',
  'sandwright: check: npm test',
];

// A short log for each run. A running run's log ends inside its check, as it would live.
export const sampleLog = (run: RunRecord): string => {
  if (run.startedAt === null) {
    return '';
  }
  const lines = run.status === 'running' ? [...checks, ...secondPass] : checks.slice(0, 2);
  return `${[...firstPass(run), ...lines].join('\n')}\n`;
};
