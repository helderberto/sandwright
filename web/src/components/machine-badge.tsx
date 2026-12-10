import { ServerIcon } from 'lucide-react';

const WIDTH = 'sm:w-36';

// The host serving the dashboard, so a remote page says which machine it is on.
// Its width is held before the name arrives, so the header does not shift.
export const MachineBadge = ({ name }: { readonly name: string | undefined }) => {
  if (name === undefined) {
    return (
      <span data-skeleton="machine" aria-hidden="true" className={`hidden sm:block ${WIDTH}`} />
    );
  }
  return name === '' ? null : (
    <span
      title="The machine serving this dashboard"
      className={`hidden items-center justify-end gap-1.5 rounded-full border border-shell-muted/40 px-2.5 py-0.5 text-xs text-shell-muted sm:inline-flex ${WIDTH}`}
    >
      <ServerIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{name}</span>
    </span>
  );
};
