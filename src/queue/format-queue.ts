import type { IssueQueue, QueueEntry } from './types.ts';

interface Lists extends Pick<IssueQueue, 'ready' | 'blocked' | 'chore'> {
  // Chains a stuck blocker stops, as stuckChains words them.
  readonly stuck?: readonly string[];
}

const table = (rows: readonly (readonly string[])[]) => {
  const widths = (rows[0] ?? []).map((_, i) => Math.max(...rows.map((row) => row[i]?.length ?? 0)));
  return rows.map(
    (row) =>
      `  ${row.map((cell, i) => (i === row.length - 1 ? cell : cell.padEnd(widths[i] ?? 0))).join('  ')}`,
  );
};

const waitsFor = ({ blockers }: QueueEntry) =>
  `waits for ${blockers.map((number) => `#${number}`).join(', ')}`;

// sandwright runs --next: ready issues in the order a batch takes them, then the blocked ones.
export const formatQueue = ({ ready, blocked, stuck = [], chore }: Lists): readonly string[] => {
  const choreLines = chore === undefined ? [] : ['', `Next chore: ${chore.brief}, due ${chore.at}`];
  if (ready.length === 0 && blocked.length === 0) {
    return [
      'No agent-ready issues. Label one agent-ready, or run sandwright triage.',
      ...(chore === undefined ? [] : choreLines.slice(1)),
    ];
  }
  const upNext =
    ready.length === 0
      ? ['Up next: nothing ready to run.']
      : [
          'Up next:',
          ...table(
            ready.map((issue, i) => [`${i + 1}. #${issue.number}`, issue.priority, issue.title]),
          ),
        ];
  const waiting =
    blocked.length === 0
      ? []
      : [
          '',
          'Blocked:',
          ...table(
            blocked.map((issue) => [
              `#${issue.number}`,
              issue.priority,
              issue.title,
              waitsFor(issue),
            ]),
          ),
        ];
  const stopped = stuck.length === 0 ? [] : ['', 'Stuck:', ...stuck.map((line) => `  ${line}`)];
  return [...upNext, ...waiting, ...stopped, ...choreLines];
};
