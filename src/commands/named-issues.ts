import type { Exec } from '#/exec';
import { fetchOpenBlockers } from '#/issues';
import type { CliArgs } from '#/shared';

const skippedLine = ({ number, blockers }: { number: number; blockers: readonly number[] }) =>
  `skipped #${number}: blocked by ${blockers.map((blocker) => `#${blocker} (open)`).join(', ')}`;

// Without numbers, fetchIssues already picks ready issues only.
// Naming an issue skips its agent-ready label check, but not its blockers.
export const namedIssues = async ({
  gh,
  cli: { issues: numbers, ignoreBlockers },
}: {
  gh: Exec;
  cli: Pick<CliArgs, 'issues' | 'ignoreBlockers'>;
}) => {
  if (numbers === null || numbers.length === 0 || ignoreBlockers) {
    return { numbers, skipped: [] };
  }
  const issues = await fetchOpenBlockers({ gh, numbers });
  const blocked = issues.filter(({ blockers }) => blockers.length > 0);
  const skipped = blocked.map(skippedLine);
  if (blocked.length === issues.length) {
    throw new Error(
      [
        'Every issue named is blocked, so nothing ran:',
        ...skipped,
        'Pass --ignore-blockers to run them anyway.',
      ].join('\n'),
    );
  }
  const ready = issues.filter(({ blockers }) => blockers.length === 0);
  return { numbers: ready.map(({ number }) => number), skipped };
};
