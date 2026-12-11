import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import type { ActOnRun } from '@/lib/run-actions';
import type { RunRecord } from '@/lib/types';

import { ActionButton } from './action-button';

interface Preview {
  readonly message: string;
  readonly commits: readonly string[];
}

interface RunDiscardProps {
  readonly run: RunRecord;
  readonly onAct: ActOnRun;
}

// Two steps: the first lists what would be lost, the second deletes it.
export const RunDiscard = ({ run, onAct }: RunDiscardProps) => {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [pending, setPending] = useState(false);
  const discard = async (confirm: boolean) => {
    setPending(true);
    const outcome = await onAct({ action: 'discard', id: run.id, body: { confirm } });
    setPending(false);
    setPreview(
      !confirm && outcome.ok ? { message: outcome.message, commits: outcome.commits ?? [] } : null,
    );
  };
  if (preview === null) {
    return (
      <ActionButton
        variant="outline"
        size="sm"
        icon={<Trash2Icon aria-hidden="true" />}
        pending={pending}
        pendingLabel="Discarding…"
        onClick={() => void discard(false)}
      >
        Discard
      </ActionButton>
    );
  }
  return (
    <div
      role="group"
      aria-label="Discard"
      className="flex basis-full flex-col gap-2 rounded-md border border-status-failed/40 p-3"
    >
      <p className="text-sm">{preview.message}</p>
      {preview.commits.length === 0 ? (
        <p className="text-sm text-muted-foreground">No commit would be lost.</p>
      ) : (
        <ul aria-label="Commits that would be lost" className="font-mono text-xs">
          {preview.commits.map((commit) => (
            <li key={commit}>{commit}</li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <ActionButton
          size="sm"
          pending={pending}
          pendingLabel="Discarding…"
          onClick={() => void discard(true)}
        >
          Discard for good
        </ActionButton>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setPreview(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};
