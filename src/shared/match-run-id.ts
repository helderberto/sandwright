import { shortRunId } from './short-run-id.ts';

interface WithId {
  readonly id: string;
}

// The runs an id names: its full id, else its short id, else every run it prefixes.
export const matchRunId = <Run extends WithId>({
  records,
  id,
}: {
  records: readonly Run[];
  id: string;
}): readonly Run[] => {
  if (id === '') {
    return [];
  }
  const tests = [
    (run: Run) => run.id === id,
    (run: Run) => shortRunId(run.id) === id,
    (run: Run) => run.id.startsWith(id) || shortRunId(run.id).startsWith(id),
  ];
  return tests.map((test) => records.filter(test)).find((found) => found.length > 0) ?? [];
};
