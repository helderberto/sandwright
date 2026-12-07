import { ENV_KEYS } from './constants.ts';

type EnvSource = Readonly<Record<string, string | undefined>>;

export const agentEnv = ({
  project,
  machine,
  host,
}: {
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
  if (!env.CLAUDE_CODE_OAUTH_TOKEN && !env.ANTHROPIC_API_KEY) {
    throw new Error(
      'No agent login. Put CLAUDE_CODE_OAUTH_TOKEN (from `claude setup-token`) in .sandwright/.env or ~/.config/sandwright/env',
    );
  }
  return env;
};

// Runs on one login share its plan limit.
export const agentLogin = (env: Readonly<Record<string, string>>) =>
  env.CLAUDE_CODE_OAUTH_TOKEN ?? env.ANTHROPIC_API_KEY ?? '';
