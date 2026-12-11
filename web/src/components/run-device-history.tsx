import { formatRelative } from '#/run-view';
import type { DeviceActionName } from '@/lib/types';
import type { RunRecord } from '@/lib/types';

import { Row } from './detail-row';

const VERBS: Readonly<Record<DeviceActionName, string>> = {
  continue: 'Continued',
  retry: 'Retried',
  resolve: 'Resolved',
  stop: 'Stopped',
};

interface RunDeviceHistoryProps {
  readonly run: RunRecord;
  readonly now: number;
}

// What paired devices did to the run, oldest first.
export const RunDeviceHistory = ({ run, now }: RunDeviceHistoryProps) => {
  const actions = run.deviceActions ?? [];
  if (actions.length === 0) {
    return null;
  }
  return (
    <dl className="flex flex-col">
      {actions.map((entry) => (
        <Row key={`${entry.action}-${entry.at}`} term={formatRelative(entry.at, now)}>
          {`${VERBS[entry.action]} from ${entry.device}`}
        </Row>
      ))}
    </dl>
  );
};
