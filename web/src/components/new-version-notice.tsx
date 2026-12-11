import { RefreshCwIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import type { HealthPayload } from '@/lib/types';
import { cn } from '@/lib/utils';

const reloadPage = () => {
  window.location.reload();
};

interface NewVersionNoticeProps {
  readonly health: HealthPayload | null;
  readonly reload?: () => void;
  readonly phone?: boolean;
}

// Remembers the build the page loaded with, so a rebuild on the server reads as new.
export const NewVersionNotice = ({
  health,
  reload = reloadPage,
  phone = false,
}: NewVersionNoticeProps) => {
  const [loaded, setLoaded] = useState<string | null>(null);
  const [later, setLater] = useState(false);
  const build = health?.build ?? null;
  if (loaded === null && build !== null) {
    setLoaded(build);
  }
  if (later || loaded === null || build === null || build === loaded) {
    return null;
  }
  return (
    <div
      role="status"
      className={cn(
        'fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] items-center gap-2 rounded-lg border bg-surface p-3 text-sm shadow-lg duration-300 ease-out-expo animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none md:bottom-14',
        phone && 'bottom-20 md:bottom-20',
      )}
    >
      <RefreshCwIcon aria-hidden="true" className="size-4 shrink-0 text-primary" />
      <p className="min-w-0 flex-1">A new version of the dashboard is ready.</p>
      <Button
        variant="ghost"
        size="sm"
        className={cn(phone && 'h-11')}
        onClick={() => {
          setLater(true);
        }}
      >
        Later
      </Button>
      <Button size="sm" className={cn(phone && 'h-11')} onClick={reload}>
        Reload
      </Button>
    </div>
  );
};
