import { GitPullRequestClosedIcon, HourglassIcon } from 'lucide-react';

import { landingLabel, type Landing, type NotMerged, type Published } from '@/lib/landing';
import { cn } from '@/lib/utils';

import { markOf } from './icon';

const PR_STYLES = {
  open: { icon: markOf('pull-request'), text: 'text-primary' },
  merged: { icon: markOf('merged'), text: 'text-status-done' },
  notMerged: { icon: GitPullRequestClosedIcon, text: 'text-status-failed' },
} as const;

interface PrLandingProps {
  readonly landing: Published | NotMerged;
  readonly className?: string;
}

export const PrLanding = ({ landing, className }: PrLandingProps) => {
  const { icon: Icon, text } = PR_STYLES[landing.kind];
  const label = landingLabel(landing);
  return (
    <a
      href={landing.url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        'inline-flex items-center gap-1 rounded-sm whitespace-nowrap hover:underline',
        text,
        className,
      )}
      aria-label={landing.number === null ? label : `PR ${label}`}
      title={landing.kind === 'notMerged' ? `Not merged: ${landing.reason}` : undefined}
      onClick={(event) => {
        event.stopPropagation();
      }}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
};

interface LandingNoteProps {
  readonly landing: Landing | null;
  readonly className?: string;
}

export const LandingNote = ({ landing, className }: LandingNoteProps) =>
  landing?.kind === 'waiting' ? (
    <p className={cn('flex items-center gap-1.5 text-xs text-status-queued', className)}>
      <HourglassIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{landingLabel(landing)}</span>
    </p>
  ) : null;
