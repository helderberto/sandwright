import { type LogStep, logSteps } from '#/run-view';
import { stripControl } from './strip-control.ts';

type Section = 'setup' | 'agent' | 'checks' | 'review';

const SECTION_LABELS: Readonly<Record<Section, string>> = {
  setup: 'Setup',
  agent: 'Agent',
  checks: 'Checks',
  review: 'Review',
};

const SECTION_STARTS: readonly (readonly [RegExp, Section])[] = [
  [/^--- Run started: /, 'setup'],
  [/^Iteration \d+\/\d+$/, 'agent'],
  [/^sandwright: (check|preflight): /, 'checks'],
  [/^sandwright: (before )?review\b/, 'review'],
];

interface Block {
  readonly section: Section;
  readonly lines: readonly string[];
}

const sectionOf = ({ line, current }: { line: string; current: Section }): Section =>
  SECTION_STARTS.find(([pattern]) => pattern.test(line))?.[1] ?? current;

const toBlocks = (blocks: readonly Block[], line: string): readonly Block[] => {
  const last = blocks.at(-1);
  const section = sectionOf({ line, current: last?.section ?? 'setup' });
  return last?.section === section
    ? [...blocks.slice(0, -1), { section, lines: [...last.lines, line] }]
    : [...blocks, { section, lines: [line] }];
};

const checkMark = (exitCode: number | null) => {
  if (exitCode === null) {
    return '…';
  }
  return exitCode === 0 ? '✓' : '✗';
};

const stepRows = (step: LogStep): readonly string[] => {
  switch (step.kind) {
    case 'status':
      return [step.text];
    case 'agent':
      return step.text.split('\n');
    case 'tool':
      return [`› ${step.name} ${step.summary}`];
    case 'check': {
      const exit = step.exitCode === null || step.exitCode === 0 ? '' : ` (exit ${step.exitCode})`;
      return [`${checkMark(step.exitCode)} ${step.command}${exit}`];
    }
  }
};

// A run's log as the rows the run pane shows: a heading per step, each tool call folded to a line.
export const logRows = ({
  lines,
  worktree,
}: {
  readonly lines: readonly string[];
  readonly worktree: string;
}): readonly string[] =>
  lines
    .reduce<readonly Block[]>(toBlocks, [])
    .flatMap((block) => [
      `── ${SECTION_LABELS[block.section]}`,
      ...logSteps({ lines: block.lines, worktree }).flatMap(stepRows).map(stripControl),
    ]);
