import type { LiveRuns } from '@/hooks/use-live-runs';
import type { NotificationSettings } from '@/hooks/use-notification-settings';
import type { Rail } from '@/hooks/use-rail';
import type { Connection } from '@/hooks/use-runs';
import type { PageSize } from '@/lib/page-runs';
import type { ThemePreference } from '@/lib/theme';
import type { HealthPayload } from '@/lib/types';

export interface RunsPageProps {
  readonly live: LiveRuns;
  readonly connection: Connection;
  readonly health: HealthPayload | null;
  readonly rail: Rail;
  readonly theme: {
    readonly preference: ThemePreference;
    readonly setPreference: (preference: ThemePreference) => void;
  };
  readonly notifications: NotificationSettings;
  readonly pageSize: PageSize;
}
