import {
  COST_LABEL,
  diffUrl,
  formatCost,
  redact,
  runCost,
  RUN_STATUS,
  shortRunId,
  statusLabel,
  type RunRecord,
} from '#/shared';

const row = ({ term, value }: { term: string; value: string | number | null }) =>
  value === null ? [] : [`${term.padEnd(8)} ${value}`];

export const overlapRows = (texts: readonly string[]) =>
  texts.flatMap((value) => row({ term: 'Overlap', value }));

const task = (record: RunRecord) =>
  record.issue === null ? record.name : `#${record.issue.number} ${record.issue.title}`;

const note = (record: RunRecord) =>
  record.handoff === null || record.handoff.note.trim() === ''
    ? []
    : [
        '',
        'Handoff note, written by the agent, not checked:',
        ...redact(record.handoff.note.trimEnd()).split('\n'),
      ];

// A host's name comes from the agent, so it is masked and shown as a quoted suggestion.
const blocked = ({ blockedHosts }: RunRecord) =>
  blockedHosts.length === 0
    ? []
    : [
        '',
        'Refused hosts:',
        ...blockedHosts.map(
          (host) => `Allow ${redact(host)}? Add "${redact(host)}" to network.allow`,
        ),
      ];

const cost = (record: RunRecord) => {
  const usd = runCost(record);
  return usd === null ? null : `${formatCost(usd)}, ${COST_LABEL}`;
};

const files = ({ diff }: RunRecord) =>
  diff === null
    ? []
    : [
        '',
        `Files changed, ${diff.files.length}: +${diff.added} -${diff.removed}`,
        ...diff.files.map(({ path, added, removed }) => `  +${added} -${removed}  ${redact(path)}`),
      ];

// sandwright runs <id>: one run, the files it changed, its latest handoff note, then the proposal
// its reviewer approved, if any. stops are the chains of blocked issues its stuck run holds up.
export const formatRun = (record: RunRecord, stops: readonly string[] = []): readonly string[] => [
  ...row({ term: 'ID', value: `${shortRunId(record.id)}  ${record.id}` }),
  ...row({ term: 'Status', value: statusLabel(record) }),
  ...row({ term: 'Task', value: task(record) }),
  ...row({ term: 'Branch', value: record.branch }),
  ...row({ term: 'Commits', value: record.commits }),
  ...row({ term: 'Cost', value: cost(record) }),
  ...row({ term: 'PR', value: record.prUrl }),
  ...row({ term: 'Diff', value: diffUrl(record) }),
  ...stops.flatMap((value) => row({ term: 'Stops', value })),
  ...row({ term: record.status === RUN_STATUS.blocked ? 'Blocked' : 'Error', value: record.error }),
  ...blocked(record),
  ...files(record),
  ...note(record),
  ...(record.proposal === null
    ? []
    : ['', 'Proposal, for you to apply to the branch:', ...record.proposal.split('\n')]),
];
