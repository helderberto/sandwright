import type { SummaryWindowChoice } from '@/hooks/use-summary-window';
import type { MachinePayload } from '@/lib/machine-types';
import type { RunRecord } from '@/lib/types';

import { LimitsLine } from './limits-line';
import { ProjectOverview } from './project-overview';
import { ReadinessBanner } from './readiness-banner';
import { ErrorState } from './states';
import { Scoreboard } from './scoreboard';
import { SinceYesterday } from './since-yesterday';
import { SummaryStrip } from './summary-strip';
import { UpNext } from './up-next';

interface RunsOverviewProps {
  // The runs can't load: say so in their place.
  readonly blocked: boolean;
  readonly runs: readonly RunRecord[] | null;
  // The runs the project, origin and search leave.
  readonly projectRuns: readonly RunRecord[] | null;
  readonly project: string | null;
  readonly machine: Pick<MachinePayload, 'watches' | 'queues' | 'flaky' | 'failing'>;
  readonly now: number;
  readonly choice: SummaryWindowChoice;
  readonly onOpen: (id: string) => void;
}

// What heads the run list: failing readiness checks, since yesterday, the summary, the limits, what runs next and the chosen project.
export const RunsOverview = ({
  blocked,
  runs,
  projectRuns,
  project,
  machine,
  now,
  choice,
  onOpen,
}: RunsOverviewProps) =>
  blocked ? (
    <ErrorState />
  ) : (
    <>
      <ReadinessBanner failing={machine.failing} />
      {projectRuns === null ? null : (
        <SinceYesterday runs={projectRuns} sightings={machine.flaky ?? []} now={now} />
      )}
      <SummaryStrip runs={projectRuns} now={now} choice={choice} />
      <Scoreboard runs={projectRuns} now={now} window={choice.value} />
      <LimitsLine runs={runs} watches={machine.watches} now={now} onOpen={onOpen} />
      <UpNext queues={machine.queues} project={project} now={now} />
      <ProjectOverview project={project} runs={projectRuns ?? []} onOpen={onOpen} />
    </>
  );
