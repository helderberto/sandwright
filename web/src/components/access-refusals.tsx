import type { AccessRefusal } from '@/lib/machine-types';

const SHOWN = 5;

const describe = (event: AccessRefusal) =>
  [event.reason, event.login, event.peer].filter((part) => part !== undefined).join(' · ');

interface AccessRefusalsProps {
  readonly refusals: readonly AccessRefusal[];
}

// The latest refused remote requests, newest first, under the machine strip. Nothing shows while there are none.
export const AccessRefusals = ({ refusals }: AccessRefusalsProps) => {
  const latest = refusals
    .filter((event) => event.kind === 'refused')
    .slice(-SHOWN)
    .toReversed();
  if (latest.length === 0) {
    return null;
  }
  return (
    <div className="mt-2 flex flex-col gap-1 text-xs">
      <span className="font-medium">Remote access refused</span>
      <ul aria-label="Refused remote requests" className="flex flex-col gap-0.5">
        {latest.map((event) => (
          <li key={`${event.at}-${describe(event)}`} className="truncate text-muted-foreground">
            <time dateTime={event.at}>{new Date(event.at).toLocaleTimeString()}</time>{' '}
            {describe(event)}
          </li>
        ))}
      </ul>
    </div>
  );
};
