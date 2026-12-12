import { Suspense } from 'react';

import { ProjectsSkeleton } from '@/components/detail-skeletons';
import { LazyProjectsPage } from '@/lazy-pages';
import { NO_MACHINE } from '@/lib/api';
import type { MachinePayload } from '@/lib/machine-types';
import { readCsrfToken } from '@/lib/run-actions';
import type { RunRecord } from '@/lib/types';

interface ProjectsScreenProps {
  readonly loading: boolean;
  readonly machine: MachinePayload;
  readonly runs: readonly RunRecord[] | null;
}

// The projects page, its skeleton until both the runs and the machine have arrived.
export const ProjectsScreen = ({ loading, machine, runs }: ProjectsScreenProps) => (
  <Suspense fallback={<ProjectsSkeleton />}>
    {loading || machine === NO_MACHINE ? (
      <ProjectsSkeleton />
    ) : (
      <LazyProjectsPage machine={machine} runs={runs ?? []} token={readCsrfToken()} />
    )}
  </Suspense>
);
