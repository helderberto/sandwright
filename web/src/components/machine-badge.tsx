import { ServerIcon } from 'lucide-react';

// The host serving the dashboard, so a remote page says which machine it is on.
export const MachineBadge = ({ name }: { readonly name: string | undefined }) =>
  name === undefined || name === '' ? null : (
    <span
      title="The machine serving this dashboard"
      className="hidden items-center gap-1.5 rounded-full border border-shell-muted/40 px-2.5 py-0.5 text-xs text-shell-muted sm:inline-flex"
    >
      <ServerIcon className="size-3.5" aria-hidden="true" />
      {name}
    </span>
  );
