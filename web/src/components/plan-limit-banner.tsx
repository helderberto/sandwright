import { planLimitNotice } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { Icon } from './icon';

interface PlanLimitBannerProps {
  readonly runs: readonly RunRecord[];
}

export const PlanLimitBanner = ({ runs }: PlanLimitBannerProps) => {
  const notice = planLimitNotice(runs);
  return notice === null ? null : (
    <p
      role="status"
      className="flex items-center gap-2 rounded-lg border bg-surface px-4 py-3 text-sm"
    >
      <Icon name="limits" className="shrink-0 text-status-queued" />
      {notice}
    </p>
  );
};
