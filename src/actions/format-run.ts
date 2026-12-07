import { redact, RUN_STATUS, shortRunId, statusLabel, type RunRecord } from '#/shared';

const row = ({ term, value }: { term: string; value: string | number | null }) =>
  value === null ? [] : [`${term.padEnd(8)} ${value}`];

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

// sandwright runs <id>: one run, its latest handoff note, then the proposal its reviewer
// approved, if any.
export const formatRun = (record: RunRecord): readonly string[] => [
  ...row({ term: 'ID', value: `${shortRunId(record.id)}  ${record.id}` }),
  ...row({ term: 'Status', value: statusLabel(record) }),
  ...row({ term: 'Task', value: task(record) }),
  ...row({ term: 'Branch', value: record.branch }),
  ...row({ term: 'Commits', value: record.commits }),
  ...row({ term: 'PR', value: record.prUrl }),
  ...row({ term: record.status === RUN_STATUS.blocked ? 'Blocked' : 'Error', value: record.error }),
  ...note(record),
  ...(record.proposal === null
    ? []
    : ['', 'Proposal, for you to apply to the branch:', ...record.proposal.split('\n')]),
];
