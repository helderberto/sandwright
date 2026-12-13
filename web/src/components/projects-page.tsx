import { ArrowLeftIcon } from 'lucide-react';
import { useMemo } from 'react';

import { useNow } from '@/hooks/use-now';
import { followLink } from '@/hooks/use-page';
import type { MachinePayload } from '@/lib/machine-types';
import { projectRows } from '@/lib/project-rows';
import type { RunRecord } from '@/lib/types';

import { PROJECTS_PAGE } from './projects-layout';
import { ProjectsTable } from './projects-table';

interface ProjectsPageProps {
  readonly machine: MachinePayload;
  readonly runs: readonly RunRecord[];
  // Null in a read-only session: the actions show disabled.
  readonly token: string | null;
}

// Every project in the machine config side by side, to see which is healthy, stuck or spent.
export const ProjectsPage = ({ machine, runs, token }: ProjectsPageProps) => {
  const now = useNow(true);
  const rows = useMemo(
    () =>
      projectRows({
        projects: machine.projects,
        data: { runs, watches: machine.watches, queues: machine.queues, now },
      }),
    [machine, runs, now],
  );
  return (
    <main className={PROJECTS_PAGE}>
      <a
        href="/"
        onClick={followLink}
        className="inline-flex w-fit items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to runs
      </a>
      <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
      <ProjectsTable rows={rows} now={now} token={token} />
    </main>
  );
};
