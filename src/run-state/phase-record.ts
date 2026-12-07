import type { CheckStart, RunPhase, RunRecord } from '#/shared';

export interface PhaseEntry {
  readonly phase: RunPhase;
  readonly detail: string | null;
}

export const checkDetail = ({ command, number, total }: CheckStart) =>
  `${command}, ${number} of ${total}`;

// The timeline gains an entry only when the phase changes: one check after another stays one.
export const enteredPhase = ({
  record,
  entry,
  now,
}: {
  record: RunRecord;
  entry: PhaseEntry;
  now: string;
}): RunRecord => {
  const moved = record.phase !== entry.phase;
  return {
    ...record,
    phase: entry.phase,
    phaseSince: moved ? now : record.phaseSince,
    phaseDetail: entry.detail,
    timeline: moved ? [...record.timeline, { phase: entry.phase, since: now }] : record.timeline,
    lastActivityAt: now,
    activity: moved ? null : record.activity,
  };
};

export const withActivity = ({
  record,
  text,
  now,
}: {
  record: RunRecord;
  text: string | null;
  now: string;
}): RunRecord => ({ ...record, lastActivityAt: now, activity: text ?? record.activity });
