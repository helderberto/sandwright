import { CheckIcon } from 'lucide-react';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const REASON_MAX_LENGTH = 500;

interface ResolveFormProps {
  readonly label: string;
  // Asked before resolving, as for a whole group: "Resolve 3 runs?"
  readonly confirm?: string | null;
  readonly onResolve: (reason: string | null) => Promise<void>;
}

// Resolve, with an optional reason, such as the release that fixed the cause.
export const ResolveForm = ({ label, confirm = null, onResolve }: ResolveFormProps) => {
  const id = useId();
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [asking, setAsking] = useState(false);
  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm !== null && !asking) {
          setAsking(true);
          return;
        }
        setPending(true);
        void onResolve(reason.trim() === '' ? null : reason.trim()).finally(() => {
          setPending(false);
          setAsking(false);
          setReason('');
        });
      }}
    >
      <label htmlFor={id} className="text-xs text-muted-foreground">
        Reason (optional)
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={reason}
          maxLength={REASON_MAX_LENGTH}
          placeholder="fixed in 0.10.1"
          className="h-8"
          onChange={(event) => {
            setReason(event.target.value);
          }}
        />
        {asking ? (
          <div role="group" aria-label={confirm ?? label} className="flex items-center gap-2">
            <span className="text-sm">{confirm}</span>
            <Button type="submit" size="sm" disabled={pending}>
              Confirm
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setAsking(false);
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button type="submit" variant="outline" size="sm" disabled={pending}>
            <CheckIcon aria-hidden="true" />
            {label}
          </Button>
        )}
      </div>
    </form>
  );
};
