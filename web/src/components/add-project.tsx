import { CopyButton } from './copy-button';

const STEPS = [
  { text: 'Set the repo up', command: 'cd <repo> && sandwright init', name: 'init' },
  {
    text: 'Label issues for agents',
    command: 'gh issue edit <number> --add-label agent-ready',
    name: 'label',
  },
] as const;

// The rail's footer: how another repo joins it.
export const AddProject = ({ hasProjects }: { readonly hasProjects: boolean }) => (
  <details open={!hasProjects} className="group/add border-t px-2 pt-3">
    <summary className="cursor-pointer text-xs font-medium tracking-wide text-muted-foreground uppercase select-none">
      Add a project
    </summary>
    <ol className="mt-2 flex flex-col gap-2 text-xs">
      {STEPS.map(({ text, command, name }) => (
        <li key={name} className="flex flex-col gap-1">
          <span>{text}</span>
          <span className="flex items-center gap-1">
            <code className="min-w-0 flex-1 truncate rounded bg-muted px-1.5 py-1" title={command}>
              {command}
            </code>
            <CopyButton value={command} label={`Copy the ${name} command`} />
          </span>
        </li>
      ))}
    </ol>
  </details>
);
