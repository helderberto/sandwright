import type { RunWork as Work } from '@/lib/types';

const files = (count: number) => (count === 1 ? '1 file' : `${count} files`);

interface RunWorkProps {
  readonly work: Work | null;
}

// The branch's commits and changes; null while unknown, as for a record without its base.
export const RunWork = ({ work }: RunWorkProps) => {
  if (work === null) {
    return null;
  }
  return (
    <section aria-label="Work so far" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">Work so far</h3>
      {work.commits.length === 0 ? (
        <p className="text-sm text-muted-foreground">No commits yet against {work.baseBranch}</p>
      ) : (
        <>
          <ol className="flex flex-col gap-1 text-sm">
            {work.commits.map(({ sha, subject }) => (
              <li key={sha} className="break-words">
                {subject}
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground tabular-nums">
            {`${files(work.files)} changed, +${work.added} −${work.removed} against ${work.baseBranch}`}
          </p>
        </>
      )}
    </section>
  );
};
