import { PauseIcon } from 'lucide-react';

import { planLimitNotice } from '@/lib/plan-limit';
import type { RunRecord } from '@/lib/types';

export const PlanLimitBanner = ({ runs }: { readonly runs: readonly RunRecord[] }) => {
  const notice = planLimitNotice(runs);
  return notice === null ? null : (
    <p
      role="status"
      className="flex items-center gap-2 rounded-lg border bg-surface px-4 py-3 text-sm"
    >
      <PauseIcon className="size-4 shrink-0 text-status-queued" aria-hidden="true" />
      {notice}
    </p>
  );
};
