import { runAgent, type RunRecord } from '#/shared';

// The sandwright run arguments that start a record's task again, on a new branch or the one given.
export const runArgv = ({
  record,
  branch = null,
  iterations = record.maxIterations,
}: {
  record: RunRecord;
  branch?: string | null;
  iterations?: number;
}): readonly string[] => [
  'run',
  ...(record.issue === null ? [record.brief] : ['--issues', String(record.issue.number)]),
  '--repo',
  record.repo,
  '--agent',
  runAgent(record),
  '--model',
  record.model,
  '--sandbox',
  record.sandbox,
  '--iterations',
  String(iterations),
  ...(branch === null ? [] : ['--branch', branch]),
];
