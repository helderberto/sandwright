import { shortRunId, statusLabel, type RunRecord } from '#/shared';

const row = ({ term, value }: { term: string; value: string | number | null }) =>
  value === null ? [] : [`${term.padEnd(8)} ${value}`];

const task = (record: RunRecord) =>
  record.issue === null ? record.name : `#${record.issue.number} ${record.issue.title}`;

// sandwright runs <id>: one run, ending with the proposal its reviewer approved, if any.
export const formatRun = (record: RunRecord): readonly string[] => [
  ...row({ term: 'ID', value: `${shortRunId(record.id)}  ${record.id}` }),
  ...row({ term: 'Status', value: statusLabel(record) }),
  ...row({ term: 'Task', value: task(record) }),
  ...row({ term: 'Branch', value: record.branch }),
  ...row({ term: 'Commits', value: record.commits }),
  ...row({ term: 'PR', value: record.prUrl }),
  ...row({ term: 'Error', value: record.error }),
  ...(record.proposal === null
    ? []
    : ['', 'Proposal, for you to apply to the branch:', ...record.proposal.split('\n')]),
];
