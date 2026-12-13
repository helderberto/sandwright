import { allowedActions, type ActionName } from '#/actions';
import { DEVICE_ACTIONS, readDeviceActions } from '#/devices';
import { isProcessAlive, readRunRecords } from '#/run-state';
import { stuckChains } from '#/run-view';
import {
  GREEN_DRAFT_REASON,
  createRedact,
  overlapText,
  overlapsOf,
  redactRecord,
  triageRuns,
  type RunOverlap,
  type RunTriage,
} from '#/shared';
import type { DashboardOptions } from './server.ts';

const noSecrets = () => [];

const stopsOf = ({
  record,
  chains,
}: {
  record: { repo: string; issue: { number: number } | null };
  chains: readonly { repo: string; blocker: number; text: string }[];
}) => {
  const stops = chains
    .filter(({ repo, blocker }) => repo === record.repo && blocker === record.issue?.number)
    .map(({ text }) => text);
  return stops.length === 0 ? {} : { stops };
};

// A green draft's run can mark its pull request ready, or close it.
const pullActions = (triage: RunTriage | undefined): readonly ActionName[] =>
  triage?.needsYou?.reason === GREEN_DRAFT_REASON ? ['ready', 'close'] : [];

const overlapsIn = ({ runId, overlaps }: { runId: string; overlaps: readonly RunOverlap[] }) => {
  const texts = overlaps.filter((overlap) => overlap.runId === runId).map(overlapText);
  return texts.length === 0 ? {} : { overlaps: texts };
};

// Every record masked before it leaves: token shapes, and the secret values of its repo.
// A paired device sees only the actions it may take, and every run shows what devices did to it.
export const readMaskedRuns = async ({
  options,
  device,
}: {
  options: DashboardOptions;
  device: boolean;
}) => {
  const records = await readRunRecords({ dir: options.runsDir });
  const readSecrets = options.readSecrets ?? noSecrets;
  const redact = createRedact(readSecrets([...new Set(records.map(({ repo }) => repo))]));
  const states = {
    pulls: (await options.readPulls?.()) ?? {},
    closedIssues: (await options.readClosedIssues?.()) ?? [],
    greenDrafts: (await options.readGreenDrafts?.()) ?? [],
  };
  const triage = triageRuns({ runs: records, states });
  const queues = (await options.readMachine?.())?.queues ?? [];
  const chains = queues.flatMap(({ repo, blocked }) =>
    stuckChains({ blocked, records: records.filter((record) => record.repo === repo) }).map(
      (chain) => ({ ...chain, repo }),
    ),
  );
  const overlaps = overlapsOf(records);
  const history = options.lan ? readDeviceActions(options.lan.devices) : [];
  return records.map((record) => ({
    ...redactRecord({ record, redact }),
    allowedActions: [
      ...allowedActions(record, isProcessAlive),
      ...pullActions(triage.get(record.id)),
    ].filter((action) => !device || DEVICE_ACTIONS.some((each) => each === action)),
    triage: triage.get(record.id),
    ...stopsOf({ record, chains }),
    ...overlapsIn({ runId: record.id, overlaps }),
    deviceActions: history.filter(({ runId }) => runId === record.id),
  }));
};
