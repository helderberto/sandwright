import { CirclePlayIcon } from 'lucide-react';
import { useId, useState } from 'react';

import { ActionButton } from './action-button';
import { DecisionButtons } from './decision-buttons';
import { formatRelative } from '#/run-view';
import type { ActOnRun } from '@/lib/run-actions';
import type { RunNote, RunRecord } from '@/lib/types';

// sandwright continue takes no longer note.
const NOTE_CAP = 2000;

interface SentNotesProps {
  readonly notes: readonly RunNote[];
  readonly now: number;
}

const SentNotes = ({ notes, now }: SentNotesProps) =>
  notes.length === 0 ? null : (
    <ul aria-label="Notes sent" className="flex flex-col gap-1.5">
      {notes.map((note) => (
        <li key={note.addedAt} className="rounded-md border bg-muted/50 p-2 text-xs">
          <p className="whitespace-pre-wrap break-words">{note.text}</p>
          <time dateTime={note.addedAt} className="text-muted-foreground tabular-nums">
            {formatRelative(note.addedAt, now)}
          </time>
        </li>
      ))}
    </ul>
  );

interface RunNextNoteProps {
  readonly run: RunRecord;
  readonly notes: readonly RunNote[];
  readonly now: number;
  // Null when the dashboard can't write, as in LAN mode.
  readonly onAct: ActOnRun | null;
}

// A one-shot note for the next pass, sent as sandwright continue --note does.
export const RunNextNote = ({ run, notes, now, onAct }: RunNextNoteProps) => {
  const id = useId();
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  if (onAct === null || !run.allowedActions.includes('continue')) {
    return null;
  }
  const note = text.trim();
  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-1.5">
      <h3 id={`${id}-title`} className="text-sm font-semibold">
        For the next pass
      </h3>
      <p className="text-xs text-muted-foreground">
        Sending it continues the run. The next pass reads it once: it isn't a chat.
      </p>
      <DecisionButtons
        run={run}
        onChoose={(answer) => {
          void onAct({ action: 'continue', id: run.id, body: { note: answer } });
        }}
      />
      <SentNotes notes={notes} now={now} />
      <form
        className="flex flex-col gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          setPending(true);
          void onAct({ action: 'continue', id: run.id, body: { note } })
            .then((outcome) => {
              if (outcome.ok) {
                setText('');
              }
            })
            .finally(() => {
              setPending(false);
            });
        }}
      >
        <label htmlFor={id} className="text-xs text-muted-foreground">
          Note
        </label>
        <textarea
          id={id}
          value={text}
          maxLength={NOTE_CAP}
          rows={3}
          placeholder="Use the v2 API, and leave the migration for later."
          className="w-full min-w-0 rounded-md border border-input bg-surface px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25"
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">
            {text.length} / {NOTE_CAP}
          </span>
          <ActionButton
            type="submit"
            variant="outline"
            size="sm"
            icon={<CirclePlayIcon aria-hidden="true" />}
            pending={pending}
            disabled={note === ''}
            pendingLabel="Continuing…"
          >
            Continue with note
          </ActionButton>
        </div>
      </form>
    </section>
  );
};
