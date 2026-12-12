import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expandHome, PROJECT_ENV_FILE, readEnvFile, type MachineConfig } from '#/config';
import { withDoctorHint } from '#/doctor';
import {
  makeStageRoot,
  prepareHost,
  presentLoginFiles,
  pruneStageRoots,
  sandboxPath,
  stageSkills,
  toolchainAccess,
} from '#/host-setup';
import { readRepoFacts } from '#/init';
import { pausePath } from '#/pause';
import { BUILT_IN_STACKS } from '#/stacks';
import type { AgentName, RunPlan } from '#/shared';
import { agentNamed, type Agent } from '#/agents';
import { agentEnv, agentLogin } from './agent-env.ts';
import { fallbackLogins } from './fallback-logins.ts';
import { MACHINE_PATHS } from './constants.ts';

// Setup problems doctor checks end with a pointer to it.
const hinted = <T>(make: () => T): T => {
  try {
    return make();
  } catch (error) {
    throw new Error(withDoctorHint(error instanceof Error ? error.message : String(error)), {
      cause: error,
    });
  }
};

const checkSkillsDir = (skillsDir: string | null) => {
  if (skillsDir !== null && !existsSync(skillsDir)) {
    throw new Error(
      withDoctorHint(
        `skillsDir ${skillsDir} not found. Clone your skills there, or fix skillsDir in ~/.config/sandwright/config.json`,
      ),
    );
  }
};

// The agents' tokens and host paths, with the host ready to start sandboxes.
export const prepareAgents = async ({
  plan,
  machine,
}: {
  plan: RunPlan;
  machine: MachineConfig;
}) => {
  const reviewer = agentNamed(plan.reviewAgent ?? plan.agent);
  const agents =
    plan.review && reviewer.name !== plan.agent
      ? [agentNamed(plan.agent), reviewer]
      : [agentNamed(plan.agent)];
  const project = readEnvFile(join(plan.repo, PROJECT_ENV_FILE));
  const machineEnv = readEnvFile(MACHINE_PATHS.envFile);
  const login = async (agent: Agent) => {
    const loginFiles = await presentLoginFiles({
      home: MACHINE_PATHS.home,
      files: agent.loginFiles,
    });
    return hinted(() =>
      agentEnv({ agent, loginFiles, project, machine: machineEnv, host: process.env }),
    );
  };
  const secretsOf = await Promise.all(agents.map(login));
  const fallback = await fallbackLogins({
    agents: (plan.fallback?.agents ?? []).filter((name) =>
      agents.every((agent) => agent.name !== name),
    ),
    login: (name) => login(agentNamed(name)),
    warn: console.warn,
  });
  const loggedIn = new Set([...agents.map(({ name }) => name), ...fallback.loggedIn]);
  const secrets = Object.fromEntries([
    ...secretsOf.flatMap((env) => Object.entries(env)),
    ...Object.entries(fallback.secrets),
  ]);
  const skillsSource =
    machine.skillsDir === undefined
      ? null
      : expandHome({ path: machine.skillsDir, home: MACHINE_PATHS.home });
  checkSkillsDir(skillsSource);
  await pruneStageRoots({ base: MACHINE_PATHS.stageDir });
  const { root } = makeStageRoot(MACHINE_PATHS.stageDir);
  const paths = {
    skillsDir: skillsSource === null ? null : join(root, 'skills'),
    home: MACHINE_PATHS.home,
    claudeHome: join(root, 'claude-home'),
    logsDir: MACHINE_PATHS.logsDir,
    toolchain: toolchainAccess({
      stacks: plan.stacks ?? BUILT_IN_STACKS,
      files: (await readRepoFacts(plan.repo)).files,
      env: process.env,
      home: MACHINE_PATHS.home,
      exists: existsSync,
    }),
  };
  if (skillsSource !== null && paths.skillsDir !== null) {
    await stageSkills({ source: skillsSource, target: paths.skillsDir });
  }
  await prepareHost({
    home: MACHINE_PATHS.home,
    repo: plan.repo,
    claudeHome: paths.claudeHome,
    logsDir: paths.logsDir,
  });
  return { secrets, paths, hasLogin: (agent: AgentName) => loggedIn.has(agent) };
};

export const enterSandboxEnv = () => {
  process.env.PATH = sandboxPath({ env: process.env, home: MACHINE_PATHS.home });
};

// Where the agent's plan limit pause lives, shared by every batch on its login.
export const agentPause = ({
  agent,
  secrets,
}: {
  agent: Agent;
  secrets: Readonly<Record<string, string>>;
}) => ({
  path: pausePath({
    dir: MACHINE_PATHS.pausesDir,
    agent: agent.name,
    login: agentLogin({ agent, env: secrets }),
  }),
});
