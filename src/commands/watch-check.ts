import type { LabelNames } from '#/labels';
import type { RunPlan, SetupPaths } from '#/shared';
import { checkIssues } from './check-follow-ups.ts';
import { learnLessons } from './learn-lessons.ts';
import type { hostTools } from './host-tools.ts';

export { checkIssues };

// What a watch does on each check: issue replies and follow-ups, then the lessons memory.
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
}) => checkIssues({ gh: tools.gh, labels, learn: learnLessons({ ...lessons, tools }) });
