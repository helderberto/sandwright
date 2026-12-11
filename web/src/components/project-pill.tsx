import { EyeIcon } from 'lucide-react';

import type { ProjectState } from '#/run-view';
import { cn } from '@/lib/utils';

import { markOf } from './icon';
import type { MarkIcon } from './status';
import { PulseDot } from './status-badge';

const PAUSED = markOf('paused');

interface PillStyle {
  readonly label: string;
  readonly className: string;
  readonly icon: MarkIcon | null;
}

export const PILLS: Readonly<Record<ProjectState, PillStyle>> = {
  running: {
    label: 'Running',
    className: 'text-foreground bg-muted border-border',
    icon: null,
  },
  queued: {
    label: 'Queued',
    className: 'text-status-queued bg-status-queued/10 border-status-queued/25',
    icon: null,
  },
  paused: {
    label: 'Paused',
    className: 'text-status-queued bg-status-queued/10 border-status-queued/25',
    icon: PAUSED,
  },
  watching: {
    label: 'Watching',
    className: 'text-status-done bg-status-done/10 border-status-done/25',
    icon: EyeIcon,
  },
  attention: {
    label: 'Needs you',
    className: 'text-status-failed bg-status-failed/10 border-status-failed/25',
    icon: null,
  },
  idle: { label: 'Idle', className: 'text-muted-foreground bg-muted border-border', icon: null },
};

export const PILL = 'inline-flex h-5 shrink-0 items-center gap-1 rounded-full border px-2 text-xs';

interface PillProps {
  readonly state: ProjectState;
}

export const Pill = ({ state }: PillProps) => {
  const pill = PILLS[state];
  const Icon = pill.icon;
  return (
    <span className={cn(PILL, pill.className)}>
      {state === 'running' ? (
        <span role="img" aria-label="Live" className="inline-flex">
          <PulseDot />
        </span>
      ) : null}
      {Icon === null ? null : <Icon className="size-3" aria-hidden="true" />}
      {pill.label}
    </span>
  );
};
