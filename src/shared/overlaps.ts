import type { RunRecord } from './types.ts';

// Two running runs that changed the same files. Each run of the pair gets one, from its side.
export interface RunOverlap {
  readonly runId: string;
  readonly other: string;
  readonly otherLabel: string;
  readonly files: readonly string[];
  // This run started after the other, so it is the one asked to narrow or wait.
  readonly later: boolean;
}

type OverlapRun = Pick<RunRecord, 'id' | 'repo' | 'status' | 'issue' | 'startedAt' | 'diff'>;

const labelOf = (run: OverlapRun) => (run.issue === null ? run.id : `#${run.issue.number}`);

const startedBefore = ({ run, other }: { run: OverlapRun; other: OverlapRun }) =>
  `${run.startedAt ?? ''} ${run.id}` < `${other.startedAt ?? ''} ${other.id}`;

const pathsOf = (run: OverlapRun) => (run.diff?.files ?? []).map(({ path }) => path);

// The running runs of one repo that changed a file in common, from each side of the pair.
export const overlapsOf = (records: readonly OverlapRun[]): readonly RunOverlap[] => {
  const running = records.filter(({ status, diff }) => status === 'running' && diff !== null);
  return running.flatMap((run) =>
    running
      .filter((other) => other.id !== run.id && other.repo === run.repo)
      .flatMap((other) => {
        const theirs = new Set(pathsOf(other));
        const files = pathsOf(run).filter((path) => theirs.has(path));
        return files.length === 0
          ? []
          : [
              {
                runId: run.id,
                other: other.id,
                otherLabel: labelOf(other),
                files,
                later: startedBefore({ run: other, other: run }),
              },
            ];
      }),
  );
};

export const overlapText = ({ files, otherLabel }: RunOverlap) =>
  `${files.join(', ')} also changed by ${otherLabel}`;
