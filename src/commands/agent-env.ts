import type { Agent } from '#/agents';
import { ENV_KEYS } from './env-keys.ts';

type EnvSource = Readonly<Record<string, string | undefined>>;

export const agentEnv = ({
  agent,
  project,
  machine,
  host,
}: {
  agent: Agent;
  project: EnvSource;
  machine: EnvSource;
  host: EnvSource;
}): Readonly<Record<string, string>> => {
  const env = Object.fromEntries(
    ENV_KEYS.flatMap((key) => {
      const value = project[key] || machine[key] || host[key];
      return value ? [[key, value] as const] : [];
    }),
  );
  if (!agent.hasLogin(env)) {
    throw new Error(
      `No ${agent.name} login. Put ${agent.loginKeys.join(' or ')} in .sandwright/.env or ~/.config/sandwright/env`,
    );
  }
  return env;
};

// Runs on one login share its plan limit.
export const agentLogin = ({
  agent,
  env,
}: {
  agent: Agent;
  env: Readonly<Record<string, string>>;
}) => agent.loginKeys.map((key) => env[key]).find(Boolean) ?? '';
