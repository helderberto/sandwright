import type { MachinePayload } from '@/lib/machine-types';

import { Icon } from './icon';

interface ReadinessBannerProps {
  readonly failing: MachinePayload['failing'];
}

export const ReadinessBanner = ({ failing }: ReadinessBannerProps) =>
  failing === undefined || failing.length === 0 ? null : (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border bg-surface px-4 py-3 text-sm"
    >
      <Icon name="failed" className="mt-0.5 shrink-0 text-status-failed" />
      <div>
        <p>sandwright is not ready</p>
        <ul className="text-muted-foreground">
          {failing.map(({ name, reason }) => (
            <li key={name}>
              {name}: {reason}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
