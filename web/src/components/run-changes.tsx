import { useState } from 'react';

import { diffUrl } from '#/shared';

import type { RunRecord } from '@/lib/types';

const SHOWN = 15;
const LINK = 'rounded-sm text-primary hover:underline';

const filesText = (count: number) => (count === 1 ? '1 file' : `${count} files`);

interface DiffLinkProps {
  readonly run: RunRecord;
}

const DiffLink = ({ run }: DiffLinkProps) => {
  const href = diffUrl(run);
  if (href === null) {
    return null;
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {run.prUrl === null ? 'Compare on GitHub' : 'Files on the pull request'}
    </a>
  );
};

interface RunChangesProps {
  readonly run: RunRecord;
}

// The files the branch changed against its base, as of the latest pass. Paths are agent text.
export const RunChanges = ({ run }: RunChangesProps) => {
  const [expanded, setExpanded] = useState(false);
  const { diff } = run;
  if (diff === null) {
    return null;
  }
  const files = expanded ? diff.files : diff.files.slice(0, SHOWN);
  return (
    <section aria-labelledby="run-changes" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="run-changes" className="text-xs text-muted-foreground">
          Files changed
        </h3>
        <span className="text-xs">
          <DiffLink run={run} />
        </span>
      </div>
      {diff.files.length === 0 ? (
        <p className="text-sm text-muted-foreground">No files changed</p>
      ) : (
        <>
          <ul aria-labelledby="run-changes" className="flex flex-col gap-0.5 text-xs">
            {files.map(({ path, added, removed }) => (
              <li key={path} className="flex items-baseline gap-3 tabular-nums">
                <span className="min-w-0 flex-1 font-mono break-all">{path}</span>
                <span className="text-status-done">+{added}</span>
                <span className="text-destructive">−{removed}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground tabular-nums">
            {`${filesText(diff.files.length)} changed, +${diff.added} −${diff.removed}`}
          </p>
          {diff.files.length > SHOWN ? (
            <button
              type="button"
              className={`${LINK} self-start text-xs`}
              aria-expanded={expanded}
              onClick={() => {
                setExpanded(!expanded);
              }}
            >
              {expanded ? 'Show fewer' : `Show all ${diff.files.length} files`}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
};
