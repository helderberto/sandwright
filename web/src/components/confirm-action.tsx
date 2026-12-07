import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';

// A button that asks once more, with the count, before it acts.
export const ConfirmAction = ({
  label,
  question,
  onConfirm,
}: {
  readonly label: string;
  readonly question: string;
  readonly onConfirm: () => Promise<void>;
}) => {
  const id = useId();
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  return asking ? (
    <div role="group" aria-labelledby={id} className="flex flex-wrap items-center gap-2">
      <span id={id} className="text-sm">
        {question}
      </span>
      <Button
        size="sm"
        variant="default"
        disabled={pending}
        onClick={() => {
          setPending(true);
          void onConfirm().finally(() => {
            setPending(false);
            setAsking(false);
          });
        }}
      >
        Confirm
      </Button>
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
