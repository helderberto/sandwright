import type { AgentName } from '#/shared';

// The fallback agents' logins. An agent without one is skipped, with a warning, and the run
// still starts on its own agent.
export const fallbackLogins = async ({
  agents,
  login,
  warn,
}: {
  agents: readonly AgentName[];
  login: (agent: AgentName) => Promise<Readonly<Record<string, string>>>;
  warn: (message: string) => void;
}): Promise<{
  secrets: Readonly<Record<string, string>>;
  loggedIn: readonly AgentName[];
}> => {
  const found = await Promise.all(
    agents.map(async (agent) => {
      try {
        return [{ name: agent, env: await login(agent) }];
      } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        warn(`sandwright: the fallback chain skips ${agent}, which has no login. ${why}`);
        return [];
      }
    }),
  );
  const logins = found.flat();
  return {
    secrets: Object.fromEntries(logins.flatMap(({ env }) => Object.entries(env))),
    loggedIn: logins.map(({ name }) => name),
  };
};
