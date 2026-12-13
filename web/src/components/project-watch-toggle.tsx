import { useBusy } from '@/hooks/use-busy';
import { READ_ONLY } from '@/lib/palette-items';
import { setProjectWatch } from '@/lib/project-watch';

import { ActionButton } from './action-button';

interface ProjectWatchToggleProps {
  readonly id: string;
  readonly name: string;
  readonly paused: boolean;
  // Null in a read-only session: the button shows, disabled.
  readonly token: string | null;
  readonly onChange: (paused: boolean) => void;
}

// Pauses or resumes one project's watch.
export const ProjectWatchToggle = ({
  id,
  name,
  paused,
  token,
  onChange,
}: ProjectWatchToggleProps) => {
  const { track, busy } = useBusy();
  const toggle = async (writeToken: string) => {
    const ok = await track('watch', () =>
      setProjectWatch({ id, action: paused ? 'resume' : 'pause', token: writeToken }),
    );
    if (ok === true) {
      onChange(!paused);
    }
  };
  return (
    <ActionButton
      variant="ghost"
      aria-label={`${paused ? 'Resume' : 'Pause'} ${name}`}
      title={token === null ? READ_ONLY : undefined}
      className="h-auto rounded-md px-2 py-0.5 text-xs"
      disabled={token === null}
      pending={busy('watch')}
      pendingLabel={paused ? 'Resuming…' : 'Pausing…'}
      onClick={() => {
        if (token !== null) {
          void toggle(token);
        }
      }}
    >
      {paused ? 'Resume' : 'Pause'}
    </ActionButton>
  );
};
