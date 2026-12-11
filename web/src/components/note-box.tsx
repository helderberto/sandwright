import { useId } from 'react';

import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

// sandwright continue takes no longer note.
const NOTE_CAP = 2000;

// Focused as the tap that opened it commits, so the keyboard opens and dictation is one tap away.
const focusOnMount = (element: HTMLTextAreaElement | null) => {
  element?.focus();
};

interface NoteBoxProps {
  readonly note: string;
  readonly onNote: (note: string) => void;
  readonly label?: string;
  // Off when the box shows with the card, so the keyboard waits for a tap.
  readonly focus?: boolean;
}

export const NoteBox = ({
  note,
  onNote,
  label = 'Note for the next pass',
  focus = true,
}: NoteBoxProps) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <textarea
        ref={focus ? focusOnMount : undefined}
        id={id}
        value={note}
        maxLength={NOTE_CAP}
        rows={3}
        enterKeyHint="send"
        className={cn(
          TAP,
          'w-full rounded-lg border border-input bg-surface px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25',
        )}
        onChange={(event) => {
          onNote(event.target.value);
        }}
      />
    </div>
  );
};
