import type { Agent, LoginFile } from '#/agents';
import { GITHUB_KEYS } from './env-keys.ts';

type EnvSource = Readonly<Record<string, string | undefined>>;

export const agentEnv = ({
  agent,
  model,
  project,
  machine,
  host,
  loginFiles = [],
}: {
  agent: Agent;
  // The keys a run stages are the ones its model logs in with, not every agent key.
  model: string;
  project: EnvSource;
  machine: EnvSource;
  host: EnvSource;
  // The agent's login files the home has: a login by themselves.
  loginFiles?: readonly LoginFile[];
}): Readonly<Record<string, string>> => {
  const keys = agent.loginKeysFor(model);
  const env = Object.fromEntries(
    [...keys, ...GITHUB_KEYS].flatMap((key) => {
      const value = project[key] || machine[key] || host[key];
      return value ? [[key, value] as const] : [];
    }),
  );
  if (loginFiles.length === 0 && !keys.some((key) => Boolean(env[key]))) {
    throw new Error(
      `No ${agent.name} login. Put ${keys.join(' or ')} in .sandwright/.env or ~/.config/sandwright/env`,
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
