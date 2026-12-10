import type { MachineConfig, ProjectConfig } from '#/config';
import type { Stack } from '#/shared';
import { BUILT_IN_STACKS, matchStacks, mergeStacks } from '#/stacks';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const LABEL = 'Stacks';

type StacksDeps = Pick<DoctorDeps, 'exec' | 'loadProjectConfig' | 'listFiles'>;

// Every value in a settings layer was checked by the stacks schema entry's parse.
const stacksIn = (settings: { readonly stacks?: unknown } | undefined) =>
  (settings?.stacks ?? []) as readonly Stack[];

const missingTools = async ({ stack, exec }: { stack: Stack; exec: DoctorDeps['exec'] }) => {
  const found = await Promise.all(
    stack.requires.map(async (bin) => ({
      bin,
      found: !(await exec({ bin, args: ['--version'] })).missing,
    })),
  );
  return found.filter(({ found: isFound }) => !isFound).map(({ bin }) => bin);
};

const checkToolchain = async ({ stack, exec }: { stack: Stack; exec: DoctorDeps['exec'] }) => {
  const missing = await missingTools({ stack, exec });
  return missing.length === 0
    ? []
    : [
        warn({
          id: `stack-${stack.name}`,
          label: `${stack.name} toolchain`,
          detail: `${missing.join(', ')} not found, so setup and checks for ${stack.name} will fail`,
          fix: stack.installHint === '' ? `install ${missing.join(', ')}` : stack.installHint,
        }),
      ];
};

// The stacks this repo uses, each with its toolchain on the host, and the project stack paths
// the machine config doesn't allow.
export const checkStacks = async ({
  repo,
  exec,
  listFiles,
  loadProjectConfig,
  machine,
}: StacksDeps & {
  repo: string;
  machine: MachineConfig | null;
}): Promise<readonly CheckResult[]> => {
  const project: ProjectConfig | null = await loadProjectConfig(repo).catch(() => null);
  const { stacks, dropped } = mergeStacks({
    builtIn: BUILT_IN_STACKS,
    machine: stacksIn(machine?.settings),
    project: stacksIn(project?.settings),
  });
  const found = matchStacks({ stacks, files: await listFiles(repo) });
  const toolchains = await Promise.all(found.map((stack) => checkToolchain({ stack, exec })));
  return [
    ok({
      id: 'stacks',
      label: LABEL,
      detail: found.length === 0 ? 'none detected' : found.map(({ name }) => name).join(', '),
    }),
    ...toolchains.flat(),
    ...(dropped.length === 0
      ? []
      : [
          warn({
            id: 'stack-paths',
            label: 'Stack toolchain paths',
            detail: `${dropped.map(({ stack, path }) => `${stack}: ${path}`).join(', ')} not allowed by the machine config, so left out`,
            fix: 'list the paths in toolchainPaths of a stack in ~/.config/sandwright/config.json',
          }),
        ]),
  ];
};
