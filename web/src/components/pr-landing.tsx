import {
  GitMergeIcon,
  GitPullRequestClosedIcon,
  GitPullRequestIcon,
  HourglassIcon,
} from 'lucide-react';

import { landingLabel, type Landing, type NotMerged, type Published } from '@/lib/landing';
import { cn } from '@/lib/utils';

const PR_STYLES = {
  open: { icon: GitPullRequestIcon, text: 'text-primary' },
  merged: { icon: GitMergeIcon, text: 'text-status-done' },
  notMerged: { icon: GitPullRequestClosedIcon, text: 'text-status-failed' },
} as const;

export const PrLanding = ({
  landing,
  className,
}: {
  readonly landing: Published | NotMerged;
  readonly className?: string;
}) => {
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

export const LandingNote = ({
  landing,
  className,
}: {
  readonly landing: Landing | null;
  readonly className?: string;
}) =>
  landing?.kind === 'waiting' ? (
    <p className={cn('flex items-center gap-1.5 text-xs text-status-queued', className)}>
      <HourglassIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{landingLabel(landing)}</span>
    </p>
  ) : null;
