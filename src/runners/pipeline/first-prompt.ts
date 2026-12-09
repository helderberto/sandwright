import { checksPrompt } from './checks-prompt.ts';
import { earlierLines } from './earlier-lines.ts';
import { carryOnPrompt } from './handoff-prompt.ts';
import { findingsLines } from './review-prompt.ts';
import type { ChecksRun } from './types.ts';

// The first pass's prompt: the task alone, or with what the run or attempt before it left.
export const firstPrompt = ({ run, task }: { run: ChecksRun; task: string }) => {
  const findings = run.findings ?? [];
  const { earlier } = run;
  const sections = [
    ...(earlier === undefined ? [] : [earlierLines(earlier)]),
    ...(findings.length === 0 ? [] : [findingsLines(findings)]),
  ];
  return sections.length === 0
    ? checksPrompt({ task, checks: run.checks })
    : carryOnPrompt({
        task,
        checks: run.checks,
        note: earlier?.note ?? '',
        from: sections.flatMap((lines, index) => (index === 0 ? lines : ['', ...lines])),
      });
};
