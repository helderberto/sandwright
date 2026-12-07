import { styleText } from 'node:util';
import type { IssueQueue, QueueEntry } from '#/queue';
import type { PlanUsage } from '#/usage';
import { ATTENTION_MARK } from './constants.ts';
import type { RunningRun, RunNeedingYou, StatusReport } from './status-report.ts';

const INDENT = '  ';

const table = (rows: readonly (readonly string[])[]) => {
  const widths = (rows[0] ?? []).map((_, i) => Math.max(...rows.map((row) => row[i]?.length ?? 0)));
  return rows.map(
    (row) =>
      `${INDENT}${row.map((cell, i) => (i === row.length - 1 ? cell : cell.padEnd(widths[i] ?? 0))).join('  ')}`,
  );
};

const section = ({ title, lines }: { title: string; lines: readonly string[] }) =>
  lines.length === 0 ? [`${title}: nothing.`] : [`${title} (${lines.length})`, ...lines];

const phaseText = ({ phase, phaseDetail }: RunningRun) => {
  const label = phase ?? 'starting';
  return phaseDetail === null ? label : `${label}: ${phaseDetail}`;
};

const runningLines = (running: readonly RunningRun[]) =>
  table(running.map((run) => [run.shortId, run.task, phaseText(run)]));

const needsYouLines = ({ runs, color }: { runs: readonly RunNeedingYou[]; color: boolean }) =>
  table(
    runs.map((run) => [
      `${ATTENTION_MARK} ${run.shortId}`,
      run.task,
      `${run.status}: ${run.cause}`,
    ]),
  ).map((line) => (color ? styleText('red', line, { validateStream: false }) : line));

const repoName = (repo: string) => repo.split(/[\\/]/).findLast((part) => part !== '') ?? repo;

const waitsFor = ({ blockers }: QueueEntry) =>
  ` (waits for ${blockers.map((number) => `#${number}`).join(', ')})`;

const queueLines = (queue: IssueQueue) => [
  `${INDENT}${repoName(queue.repo)}: ${queue.ready.length} ready, ${queue.blocked.length} blocked`,
  ...queue.ready.map((issue) => `${INDENT}${INDENT}#${issue.number} ${issue.title}`),
  ...queue.blocked.map(
    (issue) => `${INDENT}${INDENT}#${issue.number} ${issue.title}${waitsFor(issue)}`,
  ),
];

const queuesText = (queues: readonly IssueQueue[]) =>
  queues.length === 0
    ? ['Queue: unknown. sandwright runs --next checks GitHub.']
    : ['Queue', ...queues.flatMap(queueLines)];

const limitsText = ({ limits }: StatusReport) => [
  limits.maxAgents === null
    ? `Agents: ${limits.running} running, no cap`
    : `Agents: ${limits.running} running of ${limits.maxAgents} at most`,
  ...(limits.pausedUntil === null ? [] : [`Paused at the plan limit until ${limits.pausedUntil}`]),
];

const usageText = (usage: PlanUsage | null) => {
  const parts = [
    usage?.fiveHour == null ? null : `5h ${Math.round(usage.fiveHour.usedPercentage)}%`,
    usage?.sevenDay == null ? null : `week ${Math.round(usage.sevenDay.usedPercentage)}%`,
  ].filter((part) => part !== null);
  return parts.length === 0 ? [] : [`Plan usage: ${parts.join(', ')}`];
};

// sandwright status as text. Colour only when the caller says the terminal shows it.
export const formatStatusReport = ({
  report,
  color,
}: {
  report: StatusReport;
  color: boolean;
}): readonly string[] => [
  ...section({ title: 'Running', lines: runningLines(report.running) }),
  ...section({ title: 'Needs you', lines: needsYouLines({ runs: report.needsYou, color }) }),
  ...queuesText(report.queues),
  ...limitsText(report),
  ...usageText(report.usage),
  report.dashboardUrl === null
    ? 'Dashboard: not running. Start it with sandwright dashboard.'
    : `Dashboard: ${report.dashboardUrl}`,
];
