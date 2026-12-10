import { CheckIcon, CircleDashedIcon, SquareIcon, TimerOffIcon, UnplugIcon } from 'lucide-react';
import type { ComponentType } from 'react';

import type { RunStatus } from '@/lib/types';

import { markOf, type MarkProps } from './icon';

export type MarkIcon = ComponentType<MarkProps>;

const BLOCKED = markOf('blocked');
const FAILED = markOf('failed');
const PAUSED = markOf('paused');
const QUEUED = markOf('queued');

export interface StatusStyle {
  readonly label: string;
  readonly icon: MarkIcon | null;
  readonly text: string;
  readonly dot: string;
  readonly tint: string;
}

// Every status carries a label and a mark besides its colour, so colour is never the only cue.
export const STATUS_STYLES: Readonly<Record<RunStatus, StatusStyle>> = {
  running: {
    label: 'Running',
    icon: null,
    text: 'text-foreground',
    dot: 'bg-status-running-dot',
    tint: 'bg-muted border-border',
  },
  queued: {
    label: 'Queued',
    icon: QUEUED,
    text: 'text-status-queued',
    dot: 'bg-status-queued',
    tint: 'bg-status-queued/10 border-status-queued/25',
  },
  paused: {
    label: 'Paused',
    icon: PAUSED,
    text: 'text-status-queued',
    dot: 'bg-status-queued',
    tint: 'bg-status-queued/10 border-status-queued/25',
  },
  done: {
    label: 'Done',
    icon: CheckIcon,
    text: 'text-status-done',
    dot: 'bg-status-done',
    tint: 'bg-status-done/10 border-status-done/25',
  },
  incomplete: {
    label: 'Incomplete',
    icon: CircleDashedIcon,
    text: 'text-status-incomplete',
    dot: 'bg-status-incomplete',
    tint: 'bg-status-incomplete/10 border-status-incomplete/30',
  },
  // Shares incomplete's colour: both wait on a person. Its label and hand mark tell them apart.
  blocked: {
    label: 'Blocked',
    icon: BLOCKED,
    text: 'text-status-incomplete',
    dot: 'bg-status-incomplete',
    tint: 'bg-status-incomplete/10 border-status-incomplete/30',
  },
  failed: {
    label: 'Failed',
    icon: FAILED,
    text: 'text-status-failed',
    dot: 'bg-status-failed',
    tint: 'bg-status-failed/10 border-status-failed/25',
  },
  stopped: {
    label: 'Stopped',
    icon: SquareIcon,
    text: 'text-status-stopped',
    dot: 'bg-status-stopped',
    tint: 'bg-status-stopped/10 border-status-stopped/25',
  },
  interrupted: {
    label: 'Interrupted',
    icon: UnplugIcon,
    text: 'text-status-interrupted',
    dot: 'bg-status-interrupted',
    tint: 'bg-status-interrupted/10 border-status-interrupted/25',
  },
  // Shares queued's colour: its task waits for the next batch. Its label and mark tell them apart.
  'not-started': {
    label: 'Not started',
    icon: TimerOffIcon,
    text: 'text-status-queued',
    dot: 'bg-status-queued',
    tint: 'bg-status-queued/10 border-status-queued/25',
  },
};
