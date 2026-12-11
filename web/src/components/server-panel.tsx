import { use } from 'react';

import { useNow } from '@/hooks/use-now';
import { usePhoneLayout } from '@/hooks/use-phone-layout';
import type { Connection } from '@/hooks/use-runs';
import { ServerContext } from '@/lib/server-context';
import { serverFacts } from '@/lib/server-facts';
import { cn } from '@/lib/utils';

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './ui/sheet';

interface ServerPanelProps {
  readonly connection: Connection;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

// The server at a glance: how it is reached, how long it has run, and how busy its machine is.
export const ServerPanel = ({ connection, open, onOpenChange }: ServerPanelProps) => {
  const status = use(ServerContext);
  const now = useNow(true);
  const phone = usePhoneLayout();
  const facts = serverFacts({ connection, now, ...status });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={phone ? 'bottom' : 'right'} className="gap-5 p-6 sm:max-w-sm">
        <SheetHeader>
          <SheetTitle>Server</SheetTitle>
          <SheetDescription>The dashboard server and the machine it runs on.</SheetDescription>
        </SheetHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 overflow-y-auto text-sm">
          {facts.map(({ term, value, links, warn }) => (
            <div key={term} className="contents">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="flex min-w-0 flex-col gap-1">
                <span className={cn(warn && 'font-medium text-status-failed')}>{value}</span>
                {links?.map((url) => (
                  <a
                    key={url}
                    href={url}
                    className="font-mono text-xs break-all text-primary underline-offset-4 hover:underline"
                  >
                    {url}
                  </a>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </SheetContent>
    </Sheet>
  );
};
