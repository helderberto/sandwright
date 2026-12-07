import type { LiveRuns } from '@/hooks/use-live-runs';
import { useNow } from '@/hooks/use-now';
import type { Connection } from '@/hooks/use-runs';
import { formatRelative } from '@/lib/format';

import { PausedNote } from './paused-note';
import { SettingsGroup, SwitchField } from './settings-controls';

const CONNECTION_LABELS: Readonly<Record<Connection, string>> = {
  connecting: 'Connecting',
  live: 'Connected',
  reconnecting: 'Reconnecting',
  offline: 'Offline',
  unauthorized: 'Locked: open the link sandwright printed',
};

export const SettingsLive = ({
  live,
  connection,
  receivedAt,
}: {
  readonly live: LiveRuns;
  readonly connection: Connection;
  readonly receivedAt: number | null;
}) => {
  const now = useNow(true);
  return (
    <SettingsGroup title="Live updates">
      <SwitchField
        label="Live updates"
        checked={!live.paused}
        onChange={(on) => {
          live.setPaused(!on);
        }}
      />
      {live.paused ? (
        <PausedNote
          waiting={live.waiting}
          onResume={() => {
            live.setPaused(false);
          }}
        />
      ) : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Connection</dt>
        <dd>{CONNECTION_LABELS[connection]}</dd>
        <dt className="text-muted-foreground">Received</dt>
        <dd>
          {receivedAt === null
            ? 'No update yet'
            : `Last update ${formatRelative(new Date(receivedAt).toISOString(), Math.max(now, receivedAt))}`}
        </dd>
      </dl>
    </SettingsGroup>
  );
};
