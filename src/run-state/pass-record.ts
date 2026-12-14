import {
  PASS_REASON,
  type PassEnd,
  type PassStart,
  type RunLineage,
  type RunPass,
  type RunRecord,
} from '#/shared';

// The runner can't tell a continued run from a new one: the record's lineage can.
const reasonFor = ({ start, lineage }: { start: PassStart; lineage: RunLineage | null }) =>
  start.reason === PASS_REASON.first && lineage?.kind === 'continue'
    ? PASS_REASON.continue
    : start.reason;

export const startedPass = ({
  start,
  run,
}: {
  start: PassStart;
  run: { number: number; lineage: RunLineage | null; now: string };
}): RunPass => ({
  number: run.number,
  reason: reasonFor({ start, lineage: run.lineage }),
  prompt: start.prompt,
  ...(start.agent === undefined ? {} : { agent: start.agent }),
  ...(start.model === undefined ? {} : { model: start.model }),
  startedAt: run.now,
  endedAt: null,
  ended: null,
  contextSize: null,
});

export const withPasses = ({
  record,
  passes,
}: {
  record: RunRecord;
  passes: readonly RunPass[];
}): RunRecord => ({ ...record, currentPass: passes.at(-1)?.number ?? null, passes });

export const endOpenPasses = ({
  passes,
  now,
}: {
  passes: readonly RunPass[];
  now: string;
}): readonly RunPass[] =>
  passes.map((pass) => (pass.endedAt === null ? { ...pass, endedAt: now } : pass));

// The latest pass, with how it ended. Undefined before the first pass.
export const withEnd = ({ pass, end }: { pass: RunPass | undefined; end: PassEnd }) =>
  pass === undefined ? undefined : { ...pass, ...end };
