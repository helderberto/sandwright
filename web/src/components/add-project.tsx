import { PlusIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useAddProject } from '@/hooks/use-add-project';
import { cn } from '@/lib/utils';

import { CopyButton } from './copy-button';
import { SECTION_LABEL } from './section-label';

const STEPS = [
  { text: 'Set the repo up', command: 'sandwright add <path or url>', name: 'add' },
  {
    text: 'Label issues for agents',
    command: 'gh issue edit <number> --add-label agent-ready',
    name: 'label',
  },
] as const;

interface AddProjectProps {
  readonly hasProjects: boolean;
  readonly token?: string | null;
}

// The rail's footer: how another repo joins it. From this machine, a dialog does it all.
export const AddProject = ({ hasProjects, token = null }: AddProjectProps) => {
  const add = useAddProject(token);
  return (
    <details open={!hasProjects} className="group/add border-t px-2 pt-3">
      <summary className={cn('cursor-pointer select-none', SECTION_LABEL)}>Add a project</summary>
      {add.canAdd ? (
        <Button variant="outline" size="sm" className="mt-2 w-full" onClick={add.start}>
          <PlusIcon aria-hidden="true" />
          Add a project…
        </Button>
      ) : null}
      <ol className="mt-2 flex flex-col gap-2 text-xs">
        {STEPS.map(({ text, command, name }) => (
          <li key={name} className="flex flex-col gap-1">
            <span>{text}</span>
            <span className="flex items-center gap-1">
              <code
                className="min-w-0 flex-1 truncate rounded bg-muted px-1.5 py-1"
                title={command}
              >
                {command}
              </code>
              <CopyButton value={command} label={`Copy the ${name} command`} />
            </span>
          </li>
        ))}
      </ol>
      {add.dialog}
    </details>
  );
};
