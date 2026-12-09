import type { ProjectConfig } from '#/config';
import type { RunPlan } from '#/shared';
import type { Landing } from './publish-reports.ts';

// Where a batch lands its runs: the host tools, and the paths that hold a run for a person.
export const landingFor = ({
  tools,
  secrets,
  plan,
  project,
}: {
  tools: Landing['tools'];
  secrets: Readonly<Record<string, string>>;
  plan: Pick<RunPlan, 'settings' | 'merge'>;
  project: Pick<ProjectConfig, 'holdPaths' | 'labels'>;
}): Landing => ({
  tools,
  secrets: Object.values(secrets),
  labels: project.labels,
  settings: plan.settings,
  merge: plan.merge,
  holdPaths: project.holdPaths ?? [],
});
