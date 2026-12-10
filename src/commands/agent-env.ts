import type { Agent, LoginFile } from '#/agents';
import { ENV_KEYS } from './env-keys.ts';

type EnvSource = Readonly<Record<string, string | undefined>>;

export const agentEnv = ({
  agent,
  project,
  machine,
  host,
  loginFiles = [],
}: {
  agent: Agent;
  project: EnvSource;
  machine: EnvSource;
  host: EnvSource;
  // The agent's login files the home has: a login by themselves.
  loginFiles?: readonly LoginFile[];
}): Readonly<Record<string, string>> => {
  const env = Object.fromEntries(
    ENV_KEYS.flatMap((key) => {
      const value = project[key] || machine[key] || host[key];
      return value ? [[key, value] as const] : [];
    }),
  );
  if (loginFiles.length === 0 && !agent.hasLogin(env)) {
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
