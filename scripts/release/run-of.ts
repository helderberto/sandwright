export interface WorkflowRun {
  readonly databaseId: number;
  readonly headSha: string;
  readonly event: string;
}

export function runOf({ runs, sha }: { runs: readonly WorkflowRun[]; sha: string }): number | null {
  const ids = runs
    .filter((run) => run.headSha === sha && run.event === 'workflow_dispatch')
    .map((run) => run.databaseId);
  return ids.length === 0 ? null : Math.max(...ids);
}
