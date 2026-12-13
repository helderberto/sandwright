import { join } from 'node:path';
import {
  BRIEFS_DIR,
  PROJECT_FILE,
  splitHostPorts,
  type MachineConfig,
  type ProjectConfig,
} from '#/config';
import { checkNetwork } from './check-network.ts';
import { checkProjectVm } from './check-vm.ts';
import { displayPath } from './display-path.ts';
import { fail, ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

type ProjectDeps = Pick<
  DoctorDeps,
  'exec' | 'exists' | 'loadProjectConfig' | 'checkCopyPaths' | 'findBriefs'
> &
  Partial<Pick<DoctorDeps, 'findServerTests'>>;

interface ProjectInput extends ProjectDeps {
  readonly repo: string;
  // What the machine file lets a project open: host ports, the network, and the VM mode. Absent means none.
  readonly machine?: Pick<MachineConfig, 'hostPorts' | 'settings' | 'vm'>;
  readonly platform?: NodeJS.Platform;
  readonly home: string;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const loadProject = async ({
  repo,
  exists,
  loadProjectConfig,
}: ProjectInput): Promise<{ result: CheckResult; config: ProjectConfig | null }> => {
  const label = 'Project config';
  if (!(await exists(join(repo, PROJECT_FILE)))) {
    return {
      config: null,
      result: warn({
        id: 'project-config',
        label,
        detail: `no ${PROJECT_FILE}`,
        fix: 'sandwright init',
      }),
    };
  }
  try {
    const config = await loadProjectConfig(repo);
    return {
      config,
      result: ok({ id: 'project-config', label, detail: `${PROJECT_FILE} is valid` }),
    };
  } catch (error) {
    return {
      config: null,
      result: fail({
        id: 'project-config',
        label,
        detail: messageOf(error),
        fix: `fix ${PROJECT_FILE}: see docs/project-setup.md`,
      }),
    };
  }
};

const checkCopies = async ({
  repo,
  paths,
  exists,
  checkCopyPaths,
}: ProjectInput & { paths: readonly string[] }): Promise<CheckResult> => {
  const label = 'copyToWorktree';
  try {
    await checkCopyPaths({ repo, paths });
  } catch (error) {
    return fail({
      id: 'copy-paths',
      label,
      detail: messageOf(error),
      fix: `fix copyToWorktree in ${PROJECT_FILE}`,
    });
  }
  const found = await Promise.all(paths.map((path) => exists(join(repo, path))));
  const missing = paths.filter((_, i) => !found[i]);
  if (missing.length > 0) {
    return warn({
      id: 'copy-paths',
      label,
      detail: `${missing.join(', ')} not found, so runs won't get ${missing.length === 1 ? 'it' : 'them'}`,
      fix: `create ${missing.length === 1 ? 'it' : 'them'} (for node_modules, install your dependencies), or remove ${missing.length === 1 ? 'it' : 'them'} from copyToWorktree`,
    });
  }
  return ok({
    id: 'copy-paths',
    label,
    detail: paths.length === 0 ? 'nothing to copy' : `${paths.join(', ')} found`,
  });
};

const checkHostPorts = ({
  ports,
  machine,
}: {
  ports: readonly number[];
  machine: readonly number[] | undefined;
}): CheckResult => {
  const { open, dropped } = splitHostPorts({ project: ports, machine });
  if (dropped.length > 0) {
    return warn({
      id: 'host-ports',
      label: 'Host ports',
      detail: `${dropped.join(', ')} listed in sandbox.hostPorts but not allowed by the machine, so shut`,
      fix: `add ${dropped.join(', ')} to sandbox.hostPorts in the machine config`,
    });
  }
  return ok({ id: 'host-ports', label: 'Host ports', detail: open.join(', ') });
};

const checkChecks = (checks: readonly string[]): CheckResult =>
  checks.length === 0
    ? warn({
        id: 'checks',
        label: 'Checks',
        detail: "none, so a run merges as soon as the agent says it's done",
        fix: `add typecheck or test scripts to package.json, or list checks in ${PROJECT_FILE}`,
      })
    : ok({ id: 'checks', label: 'Checks', detail: checks.join(', ') });

const checkBriefs = async ({ repo, findBriefs }: ProjectInput): Promise<CheckResult> => {
  const briefs = await findBriefs(repo).catch(() => []);
  if (briefs.length === 0) {
    return warn({
      id: 'briefs',
      label: 'Briefs',
      detail: `none in ${BRIEFS_DIR}/`,
      fix: `add a Markdown brief to ${BRIEFS_DIR}/, or run sandwright run --issues`,
    });
  }
  return ok({
    id: 'briefs',
    label: 'Briefs',
    detail: `${briefs.length} in ${BRIEFS_DIR}/`,
  });
};

export const checkProject = async (input: ProjectInput): Promise<readonly CheckResult[]> => {
  const shown = displayPath({ path: input.repo, home: input.home });
  const git = await input.exec({
    bin: 'git',
    args: ['rev-parse', '--is-inside-work-tree'],
    cwd: input.repo,
  });
  if (!git.ok) {
    return [
      fail({
        id: 'project',
        label: 'Project',
        detail: `${shown} is not a git repo`,
        fix: 'run sandwright in a git repo, or pass --repo <path>',
      }),
    ];
  }
  const project = await loadProject(input);
  const [copies, briefs, vm] = await Promise.all([
    project.config === null
      ? null
      : checkCopies({ ...input, paths: project.config.copyToWorktree }),
    checkBriefs(input),
    checkProjectVm({
      repo: input.repo,
      platform: input.platform ?? process.platform,
      machineVm: input.machine?.vm,
      projectVm: project.config?.vm,
      servers: (await input.findServerTests?.(input.repo).catch(() => [])) ?? [],
      exec: input.exec,
    }),
  ]);
  const network =
    project.config === null
      ? null
      : checkNetwork({ machine: input.machine?.settings, project: project.config.settings });
  return [
    ok({ id: 'project', label: 'Project', detail: `${shown} is a git repo` }),
    project.result,
    ...(copies === null ? [] : [copies]),
    ...(project.config === null ? [] : [checkChecks(project.config.checks ?? [])]),
    ...(project.config?.hostPorts === undefined || project.config.hostPorts.length === 0
      ? []
      : [checkHostPorts({ ports: project.config.hostPorts, machine: input.machine?.hostPorts })]),
    ...(network === null ? [] : [network]),
    ...(vm === null ? [] : [vm]),
    briefs,
  ];
};
