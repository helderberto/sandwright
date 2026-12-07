import { PauseIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

const changes = (count: number): string => `${count} change${count === 1 ? '' : 's'}`;

export const PausedNote = ({
  waiting,
  onResume,
}: {
  readonly waiting: number;
  readonly onResume: () => void;
}) => (
  <div
    role="status"
    className="flex items-center gap-3 rounded-xl border bg-surface py-2 pr-2 pl-4 text-sm"
  >
    <PauseIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    <p className="min-w-0 flex-1">{`Paused, ${changes(waiting)} waiting`}</p>
    <Button size="sm" onClick={onResume}>
      Resume
    </Button>
  </div>
);
