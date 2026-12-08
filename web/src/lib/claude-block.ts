import { redact } from '#/shared';
import { logSteps } from '#/run-view';
import { nextStep } from '#/run-view';
import { worktreePath } from '#/run-view';
import { runTitle } from '#/run-view';
import type { RunRecord } from './types';

export const CLAUDE_LOG_LINES = 80;

const failedCheck = (options: {
  readonly run: RunRecord;
  readonly lines: readonly string[];
}): string | null => {
  const last = logSteps({ lines: options.lines, worktree: worktreePath(options.run) })
    .filter((step) => step.kind === 'check')
    .at(-1);
  return (last?.exitCode ?? 0) === 0 ? null : (last?.command ?? null);
};

const logSection = (lines: readonly string[]): readonly string[] =>
  lines.length === 0
    ? ['Log lines: none, the run failed before its agent started']
    : [`Last ${lines.length} log lines:`, '```', ...lines, '```'];

// One block to paste into Claude Code, masked like the logs the dashboard serves.
export const claudeBlock = (options: {
  readonly run: RunRecord;
  readonly lines: readonly string[];
}): string => {
  const { run } = options;
  const lines = options.lines.slice(-CLAUDE_LOG_LINES);
  const check = failedCheck({ run, lines });
  const commands = nextStep(run)?.commands ?? ['none'];
  return redact(
    [
      'A sandwright run needs attention. Help me fix it.',
      '',
      `Run: ${run.id}`,
      `Task: ${runTitle(run)}`,
      `Repo: ${run.repo}`,
      `Branch: ${run.branch}`,
      `Status: ${run.status}`,
      `Error: ${run.error ?? 'none'}`,
      ...(check === null ? [] : [`Failed check: ${check}`]),
      `Log: ${run.logPath}`,
      '',
      'Suggested commands:',
      ...commands,
      '',
      ...logSection(lines),
    ].join('\n'),
  );
};
