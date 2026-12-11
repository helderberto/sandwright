import type { LiveRuns } from '@/hooks/use-live-runs';
import type { NotificationSettings } from '@/hooks/use-notification-settings';
import type { HealthPayload } from '@/lib/types';

import { NotifyPrompt } from './notify-prompt';
import { PausedNote } from './paused-note';
import { PlanLimitBanner } from './plan-limit-banner';
import { UpdateBanner } from './version-notice';

interface PageNoticesProps {
  readonly health: HealthPayload | null;
  readonly live: LiveRuns;
  readonly notifications: NotificationSettings;
}

// The notes above the runs: a newer version, the plan limit, notifications and a paused list.
export const PageNotices = ({ health, live, notifications }: PageNoticesProps) => (
  <>
    <UpdateBanner health={health} />
    <PlanLimitBanner runs={live.runs ?? []} />
    {live.runs === null ? null : <NotifyPrompt settings={notifications} />}
    {live.paused ? (
      <PausedNote
        waiting={live.waiting}
        onResume={() => {
          live.setPaused(false);
        }}
      />
    ) : null}
  </>
);
