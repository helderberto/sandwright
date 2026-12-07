import { RefreshCwIcon } from 'lucide-react';

import type { HealthPayload } from '@/lib/types';

export const UpdateBanner = ({ health }: { readonly health: HealthPayload | null }) =>
  health?.outdated === true ? (
    <p
      role="status"
      className="flex items-center gap-2 rounded-lg border bg-surface px-4 py-3 text-sm"
    >
      <RefreshCwIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      {`v${health.installed} installed, restart the dashboard to use it.`}
    </p>
  ) : null;

export const VersionFooter = ({ health }: { readonly health: HealthPayload | null }) =>
  health === null ? null : (
    <footer className="text-xs text-muted-foreground">{`sandwright v${health.version}`}</footer>
  );
