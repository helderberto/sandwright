import { useId } from 'react';

import { useRunLog } from '@/hooks/use-run-log';
import { QUICK_LABELS, recommendedStep } from '@/lib/quick-actions';
import { repoName, runTitle } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { RunChanges } from './run-changes';
import { RunErrorCause } from './run-error-cause';
import { RunReviews } from './run-reviews';
import { StatusBadge } from './status-badge';

const LOG_TAIL = 20;
// sandwright continue takes no longer note.
const NOTE_CAP = 2000;

interface LogTailProps {
  readonly run: RunRecord;
}

const LogTail = ({ run }: LogTailProps) => {
  const log = useRunLog({ id: run.id, live: false });
  const lines = (log.lines ?? []).slice(-LOG_TAIL);
  return (
    <section aria-label={`Last ${LOG_TAIL} log lines`} className="flex flex-col gap-1">
      <h3 className="text-xs text-muted-foreground">Last {LOG_TAIL} log lines</h3>
      <pre className="max-h-64 overflow-auto rounded-md border bg-muted/50 p-3 font-mono text-xs break-words whitespace-pre-wrap">
        {lines.length === 0 ? 'No log yet.' : lines.join('\n')}
      </pre>
    </section>
  );
};

interface NoteBoxProps {
  readonly note: string;
  readonly onNote: (note: string) => void;
}

const NoteBox = ({ note, onNote }: NoteBoxProps) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">
        Note for the next pass
      </label>
      <textarea
        id={id}
        value={note}
        maxLength={NOTE_CAP}
        rows={2}
        placeholder="Sent with Continue. The next pass reads it once."
        className="w-full min-w-0 rounded-md border border-input bg-surface px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25"
        onChange={(event) => {
          onNote(event.target.value);
        }}
      />
    </div>
  );
};

interface TriageRunProps {
  readonly run: RunRecord;
  // The note box, when the run can continue and the page can write.
  readonly note: { readonly text: string; readonly onChange: (text: string) => void } | null;
}

// Everything needed to decide on one run: why it stopped, the review, the log and the changes.
export const TriageRun = ({ run, note }: TriageRunProps) => (
  <div className="flex flex-col gap-5">
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <StatusBadge status={run.status} />
        <span className="text-xs text-muted-foreground">{repoName(run.repo)}</span>
      </div>
      <h2 className="text-base font-semibold break-words">{runTitle(run)}</h2>
    </div>
    <RunErrorCause run={run} />
    <p className="text-sm">
      <span className="font-medium">Recommended: </span>
      {QUICK_LABELS[recommendedStep(run)]}
    </p>
    <RunReviews run={run} />
    <LogTail run={run} />
    <RunChanges key={run.id} run={run} />
    {note === null ? null : <NoteBox note={note.text} onNote={note.onChange} />}
  </div>
);
