import { Button } from '@/components/ui/button';

import { Icon } from './icon';

const changes = (count: number): string => `${count} change${count === 1 ? '' : 's'}`;

interface PausedNoteProps {
  readonly waiting: number;
  readonly onResume: () => void;
}

export const PausedNote = ({ waiting, onResume }: PausedNoteProps) => (
  <div
    role="status"
    className="flex items-center gap-3 rounded-xl border bg-surface py-2 pr-2 pl-4 text-sm"
  >
    <Icon name="paused" className="shrink-0 text-muted-foreground" />
    <p className="min-w-0 flex-1">{`Paused, ${changes(waiting)} waiting`}</p>
    <Button size="sm" onClick={onResume}>
      Resume
    </Button>
  </div>
);
