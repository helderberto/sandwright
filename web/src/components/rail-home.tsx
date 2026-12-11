import { LayersIcon, PlusIcon } from 'lucide-react';

import { useAddProject } from '@/hooks/use-add-project';
import { readCsrfToken } from '@/lib/run-actions';
import { cn } from '@/lib/utils';

import { RAIL_LINK } from './project-card';

interface RailHomeProps {
  readonly collapsed: boolean;
  readonly current: boolean;
  readonly totals: string;
  readonly onAll: () => void;
}

// The rail's first row: every project at once, and a way to add one beside it.
export const RailHome = ({ collapsed, current, totals, onAll }: RailHomeProps) => {
  const add = useAddProject(readCsrfToken());
  return (
    <div className="flex items-start gap-1">
      <a
        href="?"
        aria-current={current ? 'page' : undefined}
        aria-label={collapsed ? 'All projects' : undefined}
        className={cn(RAIL_LINK, 'flex-1', collapsed ? 'justify-center p-2' : 'flex-col px-3 py-2')}
        onClick={(event) => {
          event.preventDefault();
          onAll();
        }}
      >
        {collapsed ? (
          <LayersIcon className="size-5" aria-hidden="true" />
        ) : (
          <>
            <span className="font-medium">All projects</span>
            {totals === '' ? null : (
              <span className="text-xs text-muted-foreground tabular-nums">{totals}</span>
            )}
          </>
        )}
      </a>
      {collapsed || !add.canAdd ? null : (
        <button
          type="button"
          aria-label="Add a project"
          title="Add a project"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={add.start}
        >
          <PlusIcon className="size-4" aria-hidden="true" />
        </button>
      )}
      {add.dialog}
    </div>
  );
};
