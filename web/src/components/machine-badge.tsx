import { ServerIcon } from 'lucide-react';

const WIDTH = 'md:w-36';

interface MachineBadgeProps {
  readonly name: string | undefined;
}

// The host serving the dashboard, so a remote page says which machine it is on.
// Its slot holds the width before the name arrives, so the header does not shift.
// The pill hugs the name, so the held room sits outside its border.
export const MachineBadge = ({ name }: MachineBadgeProps) => {
  if (name === undefined) {
    return (
      <span data-skeleton="machine" aria-hidden="true" className={`hidden md:block ${WIDTH}`} />
    );
  }
  return name === '' ? null : (
    <span className={`hidden justify-end md:flex ${WIDTH}`}>
      <span
        title="The machine serving this dashboard"
        className="inline-flex h-7 rounded-full border px-2.5 min-w-0 items-center gap-1.5 border-shell-border text-xs text-shell-muted"
      >
        <ServerIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{name}</span>
      </span>
    </span>
  );
};
