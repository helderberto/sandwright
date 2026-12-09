import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expandHome, PROJECT_ENV_FILE, readEnvFile, type MachineConfig } from '#/config';
import { withDoctorHint } from '#/doctor';
import { prepareHost, presentLoginFiles, sandboxPath, versionManagerAccess } from '#/host-setup';
import { SANDBOX, type RunPlan } from '#/shared';
import { pausePath } from '#/pause';
import { agentNamed, type Agent } from '#/agents';
import { agentEnv, agentLogin } from './agent-env.ts';
import { MACHINE_PATHS, SEATBELT_TMPDIR } from './constants.ts';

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
  const secretsOf = await Promise.all(
    agents.map(async (agent) => {
      const loginFiles = await presentLoginFiles({
        home: MACHINE_PATHS.home,
        files: agent.loginFiles,
      });
      return hinted(() =>
        agentEnv({ agent, loginFiles, project, machine: machineEnv, host: process.env }),
      );
    }),
  );
  const secrets = Object.fromEntries(secretsOf.flatMap((env) => Object.entries(env)));
  const paths = {
    skillsDir:
      machine.skillsDir === undefined
        ? null
        : expandHome({ path: machine.skillsDir, home: MACHINE_PATHS.home }),
    home: MACHINE_PATHS.home,
    claudeHome: MACHINE_PATHS.claudeHome,
    logsDir: MACHINE_PATHS.logsDir,
    toolchain: versionManagerAccess({ env: process.env, home: MACHINE_PATHS.home }),
  };
  checkSkillsDir(paths.skillsDir);
  await prepareHost({
    home: MACHINE_PATHS.home,
    repo: plan.repo,
    claudeHome: paths.claudeHome,
    logsDir: paths.logsDir,
  });
  return { secrets, paths };
};

export const enterSandboxEnv = (plan: RunPlan) => {
  if (plan.sandbox === SANDBOX.seatbelt) {
    process.env.TMPDIR = SEATBELT_TMPDIR;
  }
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
