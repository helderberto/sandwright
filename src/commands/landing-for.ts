import type { ProjectConfig } from '#/config';
import type { Landing } from './publish-reports.ts';

// Where a batch lands its runs: the host tools, and the paths that hold a run for a person.
export const landingFor = ({
  tools,
  secrets,
  merge,
  project,
}: {
  tools: Landing['tools'];
  secrets: Readonly<Record<string, string>>;
  merge: boolean;
  project: Pick<ProjectConfig, 'holdPaths' | 'labels'>;
}): Landing => ({
  tools,
  secrets: Object.values(secrets),
  labels: project.labels,
  merge,
  holdPaths: project.holdPaths ?? [],
});
