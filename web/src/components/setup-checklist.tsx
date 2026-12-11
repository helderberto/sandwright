import { CircleAlertIcon, CircleCheckIcon, CircleXIcon } from 'lucide-react';

import type { SetupCheck } from '@/lib/project-setup';
import { cn } from '@/lib/utils';

const ICONS = {
  ok: { Icon: CircleCheckIcon, tone: 'text-status-done', name: 'ready' },
  warn: { Icon: CircleAlertIcon, tone: 'text-status-interrupted', name: 'to look at' },
  fail: { Icon: CircleXIcon, tone: 'text-status-failed', name: 'failing' },
} as const;

interface SetupChecklistProps {
  readonly checks: readonly SetupCheck[];
}

// What sandwright doctor found for the new project, problems first.
export const SetupChecklist = ({ checks }: SetupChecklistProps) => {
  const sorted = checks.toSorted((a, b) => Number(a.status === 'ok') - Number(b.status === 'ok'));
  return (
    <section aria-labelledby="setup-checks" className="flex flex-col gap-2 text-sm">
      <h3 id="setup-checks" className="font-medium">
        Checks
      </h3>
      <ul className="flex flex-col gap-1.5">
        {sorted.map((check) => {
          const { Icon, tone, name } = ICONS[check.status];
          return (
            <li key={check.label} className="flex items-start gap-2">
              <Icon aria-label={name} className={cn('mt-0.5 size-4 shrink-0', tone)} />
              <div className="min-w-0 flex-1">
                <span className="font-medium">{check.label}</span>{' '}
                <span className="text-muted-foreground">{check.detail}</span>
                {check.fix === null ? null : (
                  <code className="mt-0.5 block break-words rounded bg-muted px-1.5 py-0.5 text-xs">
                    {check.fix}
                  </code>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
