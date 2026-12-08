import { formatRelative } from '@/lib/format';
import type { DeviceActionName } from '@/lib/device-types';
import type { RunRecord } from '@/lib/types';

import { Row } from './detail-row';

const VERBS: Readonly<Record<DeviceActionName, string>> = {
  continue: 'Continued',
  retry: 'Retried',
  resolve: 'Resolved',
  stop: 'Stopped',
};

// What paired devices did to the run, oldest first.
export const RunDeviceHistory = ({
  run,
  now,
}: {
  readonly run: RunRecord;
  readonly now: number;
}) => {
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
