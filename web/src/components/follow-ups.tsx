import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { FollowUpItem } from '@/lib/types';

const NOTE_MAX_LENGTH = 1000;

export type FailFollowUp = (runId: string, note: string) => Promise<void>;

interface FailFormProps {
  readonly runId: string;
  readonly onFail: FailFollowUp;
}

const FailForm = ({ runId, onFail }: FailFormProps) => {
  const id = useId();
  const [note, setNote] = useState('');
  const [pending, setPending] = useState(false);
  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        void onFail(runId, note.trim()).finally(() => {
          setPending(false);
          setNote('');
        });
      }}
    >
      <label htmlFor={id} className="text-xs text-muted-foreground">
        What failed
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={note}
          maxLength={NOTE_MAX_LENGTH}
          className="h-8"
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          It failed
        </Button>
      </div>
    </form>
  );
};

interface FollowUpsProps {
  readonly followUps: readonly FollowUpItem[];
  readonly onFail: FailFollowUp | null;
}

// Checks only a person can make: each follow-up's checklist, and the one move that opens a fix.
// onFail is null where the page can't write, such as a phone.
export const FollowUps = ({ followUps, onFail }: FollowUpsProps) =>
  followUps.length === 0 ? null : (
    <section aria-label="Checks only you can make" className="flex flex-col gap-3">
      <h2 className="text-sm font-medium">Checks only you can make</h2>
      <ul className="flex flex-col gap-3">
        {followUps.map((followUp) => (
          <li key={followUp.url} className="flex flex-col gap-2 rounded-lg border p-3">
            <a
              href={followUp.url}
              className="text-sm font-medium underline-offset-2 hover:underline"
            >
              {followUp.title}
            </a>
            <ul className="flex flex-col gap-1 text-sm">
              {followUp.criteria.map(({ text, done }) => (
                <li key={text} className="flex gap-2">
                  <span aria-hidden="true">{done ? '[x]' : '[ ]'}</span>
                  <span className="sr-only">{done ? `Done: ${text}` : `To check: ${text}`}</span>
                  <span aria-hidden="true">{text}</span>
                </li>
              ))}
            </ul>
            {onFail !== null && followUp.runId !== null ? (
              <FailForm runId={followUp.runId} onFail={onFail} />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
