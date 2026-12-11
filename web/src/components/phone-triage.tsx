import { useState } from 'react';

import type { RunRecord } from '@/lib/types';

import { TriageCard, type HoldStep } from './triage-card';

export type { HoldStep } from './triage-card';

interface PhoneTriageProps {
  readonly runs: readonly RunRecord[];
  readonly canAct: boolean;
  readonly onStep: HoldStep;
  readonly onOpen: (id: string) => void;
  // The run to show first; the first run when null.
  readonly start?: string | null;
}

// Needs attention on a phone: one run per screen, its recommended step under the thumb.
export const PhoneTriage = ({ runs, canAct, onStep, onOpen, start = null }: PhoneTriageProps) => {
  const [skipped, setSkipped] = useState(() =>
    Math.max(
      0,
      runs.findIndex((run) => run.id === start),
    ),
  );
  const index = runs.length === 0 ? 0 : skipped % runs.length;
  const run = runs[index];
  if (run === undefined) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Nothing needs you.</p>;
  }
  return (
    <TriageCard
      key={run.id}
      run={run}
      position={`${index + 1} of ${runs.length}`}
      canAct={canAct}
      onStep={onStep}
      onOpen={onOpen}
      onSkip={() => {
        setSkipped((count) => count + 1);
      }}
    />
  );
};
