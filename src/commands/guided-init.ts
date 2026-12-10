import {
  asksForVm,
  detectStack,
  findPorts,
  findServerTests,
  mergeConfig,
  withMachineHostPorts,
  withProjectHostPorts,
  withProjectVm,
  type InitArgs,
  type RepoFacts,
} from '#/init';
import { parseStacks } from '#/config';
import type { Stack } from '#/shared';
import { BUILT_IN_STACKS, mergeStacks } from '#/stacks';
import type { Ask } from './ask-yes-no.ts';

type Raw = Readonly<Record<string, unknown>>;

// Everything guidedInit touches, so the flow runs against fakes. The adapters are in init-command.
export interface GuidedInitDeps {
  readonly ask: Ask | null;
  readonly log: (line: string) => void;
  readonly hasProject: () => Promise<boolean>;
  readonly scaffold: () => Promise<readonly string[]>;
  readonly readFacts: () => Promise<RepoFacts>;
  readonly readProject: () => Promise<Raw | null>;
  readonly writeProject: (raw: Raw) => Promise<void>;
  readonly readMachine: () => Promise<Raw>;
  readonly writeMachine: (raw: Raw) => Promise<void>;
  readonly offerLabels: (ask: Ask | null) => Promise<void>;
  readonly isWatched: () => Promise<boolean>;
  readonly watch: () => Promise<void>;
  readonly serviceInstalled: () => boolean;
  readonly installService: () => Promise<void>;
  readonly doctor: () => Promise<string>;
}

interface Offer {
  readonly question: string;
  readonly hint: string;
  readonly run: () => Promise<void>;
}

// Asks, then runs. With nobody to ask, or a no, it names the command for later.
const offer = async ({
  deps,
  args,
  step,
}: {
  deps: GuidedInitDeps;
  args: InitArgs;
  step: Offer;
}) => {
  if (args.dryRun) {
    deps.log(`Would ask: ${step.question}`);
    return false;
  }
  if (deps.ask === null || !(await deps.ask(step.question))) {
    deps.log(step.hint);
    return false;
  }
  await step.run();
  return true;
};

const stacksOf = (raw: Raw): readonly Stack[] =>
  raw.stacks === undefined
    ? []
    : parseStacks({ file: 'config.json', path: 'stacks', value: raw.stacks });

const projectConfig = async ({ deps, args }: { deps: GuidedInitDeps; args: InitArgs }) => {
  if (!args.dryRun && !(await deps.hasProject())) {
    (await deps.scaffold()).forEach((file) => deps.log(`created  ${file}`));
  }
  const facts = await deps.readFacts();
  const existing = (await deps.readProject()) ?? {};
  const { stacks } = mergeStacks({
    builtIn: BUILT_IN_STACKS,
    machine: stacksOf(await deps.readMachine()),
    project: stacksOf(existing),
  });
  const { next, changes } = mergeConfig({ existing, proposal: detectStack(facts, stacks) });
  deps.log(changes.length === 0 ? 'config.json already has everything detected.' : 'config.json:');
  changes.forEach((line) => deps.log(line));
  return { existing, next, ports: findPorts(facts), servers: findServerTests(facts) };
};

const hostPorts = async ({
  deps,
  args,
  next,
  ports,
}: {
  deps: GuidedInitDeps;
  args: InitArgs;
  next: Raw;
  ports: readonly number[];
}) => {
  const forProject = withProjectHostPorts({ raw: next, ports });
  const machine = await deps.readMachine();
  const forMachine = withMachineHostPorts({ raw: machine, ports });
  const accepted =
    forProject !== next &&
    (await offer({
      deps,
      args,
      step: {
        question: `Open ports ${ports.join(', ')} to runs (sandbox.hostPorts in .sandwright/config.json)?`,
        hint: 'Skipped sandbox.hostPorts. Add the ports by hand, or run sandwright init again.',
        run: async () => {},
      },
    }));
  if (JSON.stringify(forMachine) !== JSON.stringify(machine)) {
    await offer({
      deps,
      args,
      step: {
        question: `Allow host ports ${ports.join(', ')} in ~/.config/sandwright/config.json (sandbox.hostPorts)?`,
        hint: 'Skipped the machine allowlist. A project opens a port only when the machine allows it too.',
        run: () => deps.writeMachine(forMachine),
      },
    });
  }
  return accepted ? forProject : next;
};

const vmMode = async ({
  deps,
  args,
  next,
  servers,
}: {
  deps: GuidedInitDeps;
  args: InitArgs;
  next: Raw;
  servers: readonly string[];
}) => {
  const accepted = await offer({
    deps,
    args,
    step: {
      question: `Its tests start local servers (${servers.join(', ')}), which Seatbelt on macOS can't run safely. Ask for the VM mode (sandbox.vm in .sandwright/config.json)?`,
      hint: 'Skipped sandbox.vm. On macOS, set it in .sandwright/config.json and in ~/.config/sandwright/config.json, then set up the VM: see docs/sandbox-vm.md.',
      run: async () => {},
    },
  });
  return accepted ? withProjectVm(next) : next;
};

// One guided setup for a repo, safe to run again: only what's missing is added.
export const guidedInit = async ({ deps, args }: { deps: GuidedInitDeps; args: InitArgs }) => {
  const { existing, next, ports, servers } = await projectConfig({ deps, args });
  const withPorts = ports.length === 0 ? next : await hostPorts({ deps, args, next, ports });
  const final =
    servers.length === 0 || asksForVm(withPorts)
      ? withPorts
      : await vmMode({ deps, args, next: withPorts, servers });
  if (!args.dryRun && final !== existing) {
    await deps.writeProject(final);
  }
  if (args.dryRun) {
    deps.log('Would ask: Create the GitHub labels sandwright reads?');
    deps.log('Dry run: nothing written.');
  } else {
    await deps.offerLabels(deps.ask);
  }
  if (!(await deps.isWatched())) {
    await offer({
      deps,
      args,
      step: {
        question: 'Watch this repo for ready issues?',
        hint: 'Run sandwright watch add to watch this repo.',
        run: deps.watch,
      },
    });
  }
  if (!deps.serviceInstalled()) {
    await offer({
      deps,
      args,
      step: {
        question: 'Install the sandwright service, so the watch starts at login?',
        hint: 'Run sandwright service install to start the watch at login.',
        run: deps.installService,
      },
    });
  }
  deps.log(await deps.doctor());
};
