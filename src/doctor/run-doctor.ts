import { join } from 'node:path';
import { agentNamed } from '#/agents';
import { PROJECT_ENV_FILE, sandboxFor } from '#/config';
import { AGENT } from '#/shared';
import { checkClaude } from './check-claude.ts';
import { checkCodex } from './check-codex.ts';
import { checkDashboard } from './check-dashboard.ts';
import { checkGh } from './check-gh.ts';
import { checkLeftoverWorktrees } from './check-leftover-worktrees.ts';
import { checkLinger } from './check-linger.ts';
import { checkLogin } from './check-login.ts';
import { checkLoad } from './check-load.ts';
import { checkMachineConfig, checkSkills, loadMachine } from './check-machine-config.ts';
import { checkNode } from './check-node.ts';
import { checkLabels } from './check-labels.ts';
import { checkRemote } from './check-remote.ts';
import { checkProject } from './check-project.ts';
import { reviewerSpecs } from './reviewer-specs.ts';
import { checkSandbox } from './check-sandbox.ts';
import { checkService } from './check-service.ts';
import { checkStateDirs } from './check-state-dirs.ts';
import { checkUsage } from './check-usage.ts';
import { checkUser } from './check-user.ts';
import { fail, warn } from './result.ts';
import type { CheckResult, DoctorDeps, DoctorFacts, MachineLoad } from './types.ts';
import { withTimeout } from './with-timeout.ts';

interface CheckSpec {
  readonly id: string;
  readonly label: string;
  // A broken optional check warns instead of failing.
  readonly optional: boolean;
  readonly run: () => Promise<CheckResult | readonly CheckResult[]>;
}

// The project's agent beats the machine's, as in a run. A project config that won't load counts as none.
const agentOf = async ({
  deps,
  repo,
  machine,
}: {
  deps: DoctorDeps;
  repo: string | null;
  machine: MachineLoad;
}) => {
  const project = repo === null ? null : await deps.loadProjectConfig(repo).catch(() => null);
  const defaults = { ...machine.config?.defaults, ...project?.defaults };
  return { agent: agentNamed(defaults.agent ?? AGENT.claudeCode), defaults };
};

const specsFor = async ({
  deps,
  facts,
}: {
  deps: DoctorDeps;
  facts: DoctorFacts;
}): Promise<readonly CheckSpec[]> => {
  const { paths, repo } = facts;
  const machine = await loadMachine({ path: paths.configFile, ...deps });
  const { agent, defaults } = await agentOf({ deps, repo, machine });
  const sandbox = machine.config?.defaults.sandbox ?? sandboxFor(facts.platform);
  const home = paths.home;
  return [
    {
      id: 'node',
      label: 'Node',
      optional: false,
      run: async () => checkNode({ version: facts.nodeVersion, engine: await deps.readEngines() }),
    },
    {
      id: 'sandbox',
      label: 'Sandbox',
      optional: false,
      run: () => checkSandbox({ sandbox, platform: facts.platform, ...deps }),
    },
    { id: 'user', label: 'User', optional: false, run: async () => checkUser({ uid: facts.uid }) },
    ...(agent.name === AGENT.claudeCode
      ? [{ id: 'claude', label: 'Claude Code', optional: false, run: () => checkClaude(deps) }]
      : []),
    ...(agent.name === AGENT.codex
      ? [{ id: 'codex', label: 'Codex', optional: false, run: () => checkCodex(deps) }]
      : []),
    {
      id: 'login',
      label: 'Agent login',
      optional: false,
      run: () =>
        checkLogin({
          ...deps,
          agent,
          projectEnvFile: repo === null ? null : join(repo, PROJECT_ENV_FILE),
          machineEnvFile: paths.envFile,
          hostEnv: facts.hostEnv,
          home,
          now: facts.now,
        }),
    },
    ...reviewerSpecs({ agent, defaults, deps, facts }),
    {
      id: 'machine-config',
      label: 'Machine config',
      optional: false,
      run: async () => checkMachineConfig({ load: machine, path: paths.configFile, home }),
    },
    {
      id: 'load',
      label: 'Machine load',
      optional: true,
      run: async () => checkLoad({ config: machine.config, cores: facts.cores }),
    },
    {
      id: 'skills',
      label: 'Skills',
      optional: false,
      run: () => checkSkills({ ...deps, config: machine.config, path: paths.configFile, home }),
    },
    ...(repo === null
      ? []
      : [
          {
            id: 'project',
            label: 'Project',
            optional: false,
            run: () => checkProject({ ...deps, repo, home }),
          },
          {
            id: 'leftover-worktrees',
            label: 'Leftover worktrees',
            optional: true,
            run: () => checkLeftoverWorktrees({ ...deps, repo, runsDir: paths.runsDir }),
          },
          {
            id: 'labels',
            label: 'Labels',
            optional: true,
            run: () => checkLabels({ ...deps, repo }),
          },
        ]),
    { id: 'gh', label: 'gh', optional: true, run: () => checkGh(deps) },
    {
      id: 'state-dirs',
      label: 'State folders',
      optional: false,
      run: () =>
        checkStateDirs({ ...deps, dirs: [paths.logsDir, paths.runsDir, paths.controlDir], home }),
    },
    {
      id: 'dashboard',
      label: 'Dashboard',
      optional: true,
      run: () => checkDashboard({ ...deps, distDir: paths.distDir }),
    },
    {
      id: 'remote',
      label: 'Remote access',
      optional: false,
      run: async () => checkRemote(machine.config?.remote),
    },
    {
      id: 'service',
      label: 'Login service',
      optional: true,
      run: () =>
        checkService({ ...deps, platform: facts.platform, home, headless: facts.headless }),
    },
    ...(facts.headless
      ? [
          {
            id: 'linger',
            label: 'Lingering',
            optional: false,
            run: () => checkLinger({ ...deps, user: facts.user }),
          },
        ]
      : []),
    {
      id: 'plan-usage',
      label: 'Plan usage',
      optional: true,
      run: () => checkUsage({ ...deps, path: paths.usageFile, now: facts.now }),
    },
  ];
};

// Every check runs at once, each under its own timeout, so doctor never hangs.
export const runDoctor = async (input: {
  deps: DoctorDeps;
  facts: DoctorFacts;
}): Promise<readonly CheckResult[]> => {
  const specs = await specsFor(input);
  const results = await Promise.all(
    specs.map(({ id, label, optional, run }) =>
      withTimeout<CheckResult | readonly CheckResult[]>({
        task: run,
        timeoutMs: input.facts.timeoutMs,
        fallback: (reason) =>
          (optional ? warn : fail)({
            id,
            label,
            detail: `the check didn't finish: ${reason}`,
            fix: 'run sandwright doctor again',
          }),
      }),
    ),
  );
  return results.flat();
};
