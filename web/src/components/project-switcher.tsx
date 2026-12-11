import { CheckIcon, ChevronDownIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useAddProject } from '@/hooks/use-add-project';
import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

export interface SwitcherProject {
  readonly value: string;
  readonly label: string;
  readonly needsYou: number;
}

interface ChoiceProps {
  readonly label: string;
  readonly needsYou?: number;
  readonly current: boolean;
  readonly onPick: () => void;
}

const Choice = ({ label, needsYou = 0, current, onPick }: ChoiceProps) => (
  <li>
    <button
      type="button"
      aria-current={current ? 'true' : undefined}
      aria-label={needsYou > 0 ? `${label}, ${needsYou} need you` : label}
      className={cn(
        TAP,
        'flex w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-muted aria-[current=true]:bg-muted',
      )}
      onClick={onPick}
    >
      <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
      {needsYou > 0 ? (
        <span className="rounded-full bg-status-failed/15 px-2 text-xs font-medium text-status-failed">
          {needsYou}
        </span>
      ) : null}
      <CheckIcon aria-hidden="true" className={cn('size-4', !current && 'invisible')} />
    </button>
  </li>
);

interface ProjectSwitcherProps {
  readonly projects: readonly SwitcherProject[];
  readonly value: string | null;
  readonly onPick: (value: string | null) => void;
  // The page's write token: this machine adds a project from the list, other devices are told how.
  readonly token?: string | null;
}

// The phone's title is the project in view; a tap lists them all, like an app's workspace switcher.
export const ProjectSwitcher = ({
  projects,
  value,
  onPick,
  token = null,
}: ProjectSwitcherProps) => {
  const [open, setOpen] = useState(false);
  const add = useAddProject(token);
  const label = projects.find((project) => project.value === value)?.label ?? 'All projects';
  const pick = (next: string | null) => {
    onPick(next);
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        aria-label={`Project: ${label}`}
        className={cn(TAP, 'flex items-center gap-1 rounded-md px-1 font-semibold')}
        onClick={() => {
          setOpen(true);
        }}
      >
        <span className="truncate">{label}</span>
        <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="px-2 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-1 h-1 w-10 rounded-full bg-muted-foreground/30"
          />
          <SheetTitle className="flex h-8 items-center px-3 pr-12">Projects</SheetTitle>
          <ul className="mt-2 flex flex-col gap-0.5">
            <Choice
              label="All projects"
              current={value === null}
              onPick={() => {
                pick(null);
              }}
            />
            {projects.map((project) => (
              <Choice
                key={project.value}
                label={project.label}
                needsYou={project.needsYou}
                current={project.value === value}
                onPick={() => {
                  pick(project.value);
                }}
              />
            ))}
          </ul>
          <div className="mt-2 border-t px-1 pt-2">
            {add.canAdd ? (
              <button
                type="button"
                className={cn(
                  TAP,
                  'flex w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-muted',
                )}
                onClick={() => {
                  setOpen(false);
                  add.start();
                }}
              >
                <PlusIcon aria-hidden="true" className="size-4" />
                Add a project…
              </button>
            ) : (
              <p className="px-2 py-2 text-sm text-muted-foreground">
                Add projects from the Mac: Add a project in the side panel, or sandwright add with a
                folder or GitHub URL.
              </p>
            )}
          </div>
        </SheetContent>
      </Sheet>
      {add.dialog}
    </>
  );
};
