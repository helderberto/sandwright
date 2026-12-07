import type { TriageResult } from './types.ts';

// sandwright triage --json. The body stays out: it's long, and the issue is a link away.
export const triageJson = ({
  results,
  dryRun,
}: {
  results: readonly TriageResult[];
  dryRun: boolean;
}) =>
  JSON.stringify(
    {
      dryRun,
      results: results.map(({ issue, decision, action }) => ({
        issue: { number: issue.number, title: issue.title, author: issue.author },
        decision,
        action,
      })),
    },
    null,
    2,
  );
