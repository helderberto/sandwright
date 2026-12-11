import { useId, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';

import { ActionButton } from './action-button';

interface ConfirmActionProps {
  readonly label: string;
  readonly question: string;
  // The Confirm button's label while it works.
  readonly pendingLabel?: string;
  readonly onConfirm: () => Promise<void>;
  // What it acts on, under the question.
  readonly detail?: ReactNode;
}

// A button that asks once more, with the count, before it acts.
export const ConfirmAction = ({
  label,
  question,
  pendingLabel = 'Working…',
  onConfirm,
  detail = null,
}: ConfirmActionProps) => {
  const id = useId();
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  return asking ? (
    <div role="group" aria-labelledby={id} className="flex flex-wrap items-center gap-2">
      <span id={id} className="text-sm">
        {question}
      </span>
      {detail}
      <ActionButton
        size="sm"
        variant="default"
        pending={pending}
        pendingLabel={pendingLabel}
        onClick={() => {
          setPending(true);
          void onConfirm().finally(() => {
            setPending(false);
            setAsking(false);
          });
        }}
      >
        Confirm
      </ActionButton>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          setAsking(false);
        }}
      >
        Cancel
      </Button>
    </div>
  ) : (
    <Button
      size="sm"
      variant="outline"
      onClick={() => {
        setAsking(true);
      }}
    >
      {label}
    </Button>
  );
};
