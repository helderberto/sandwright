import type { LabelNames } from '#/labels';
import type { RunPlan, SetupPaths } from '#/shared';
import { checkIssues } from './check-follow-ups.ts';
import { learnLessons } from './learn-lessons.ts';
import type { hostTools } from './host-tools.ts';

export { checkIssues };

// What a watch does: issue replies and follow-ups on each check, and the lessons memory beside the runs.
export const watchCheck = ({
  labels,
  tools,
  ...lessons
}: {
  labels: LabelNames;
  tools: ReturnType<typeof hostTools>;
  plan: RunPlan;
  paths: SetupPaths;
  secrets: Readonly<Record<string, string>>;
  stamp: string;
  signal: AbortSignal;
}) => ({
  onCheck: checkIssues({ gh: tools.gh, labels }),
  learn: learnLessons({ ...lessons, tools }),
});
