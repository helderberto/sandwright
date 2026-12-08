import type { ReactNode } from 'react';

import { useProjectLinks } from '@/hooks/use-project-links';
import { describeDefaults } from '@/lib/run-defaults';
import { repoName } from '#/run-view';
import type { MachinePayload } from '@/lib/machine-types';
import type { HealthPayload, RunDefaults } from '@/lib/types';

import { CopyButton } from './copy-button';
import { SettingsGroup } from './settings-controls';

const MACHINE_COMMAND = '$EDITOR ~/.config/sandwright/config.json';

const projectCommand = (repo: string): string => `$EDITOR ${repo}/.sandwright/config.json`;

const Fact = ({ term, children }: { readonly term: string; readonly children: ReactNode }) => (
  <>
    <dt className="text-muted-foreground">{term}</dt>
    <dd className="min-w-0">{children}</dd>
  </>
);

const Command = ({ value }: { readonly value: string }) => (
  <span className="flex min-w-0 items-center gap-1">
    <code className="truncate font-mono text-xs">{value}</code>
    <CopyButton value={value} label={`Copy ${value}`} className="size-6" />
  </span>
);

const Defaults = ({ defaults }: { readonly defaults: Partial<RunDefaults> }) => {
  const lines = describeDefaults(defaults);
  if (lines.length === 0) {
    return <span className="text-muted-foreground">None set</span>;
  }
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3">
      {lines.map(({ label, value }) => (
        <Fact key={label} term={label}>
          {value}
        </Fact>
      ))}
    </dl>
  );
};

const agentCap = (maxAgents: number | null): string =>
  maxAgents === null ? 'No cap' : `${maxAgents} agent${maxAgents === 1 ? '' : 's'}`;

// Read-only: each value names the file to edit, and the dashboard never writes it.
export const SettingsAbout = ({
  health,
  machine,
  lan,
}: {
  readonly health: HealthPayload | null;
  readonly machine: MachinePayload;
  readonly lan: boolean;
}) => {
  const projects = useProjectLinks();
  return (
    <SettingsGroup title="About">
      <dl className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-2 text-sm">
        <Fact term="Running">{health === null ? '…' : `v${health.version}`}</Fact>
        <Fact term="Installed">{health === null ? '…' : `v${health.installed}`}</Fact>
        <Fact term="Dashboard">{lan ? 'Another device, read-only' : 'This machine'}</Fact>
        <Fact term="Agent cap">{agentCap(machine.maxAgents)}</Fact>
        <Fact term="Machine defaults">
          <Defaults defaults={machine.defaults} />
        </Fact>
        <Fact term="Change them">
          <Command value={MACHINE_COMMAND} />
        </Fact>
        {projects.map(({ repo, defaults }) => (
          <Fact key={repo} term={repoName(repo)}>
            {defaults === null || defaults === undefined ? (
              <span className="text-muted-foreground">Its config can’t be read</span>
            ) : (
              <Defaults defaults={defaults} />
            )}
            <Command value={projectCommand(repo)} />
          </Fact>
        ))}
      </dl>
    </SettingsGroup>
  );
};
