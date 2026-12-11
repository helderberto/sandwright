import { join } from 'node:path';
import { agentNamed, type Agent } from '#/agents';
import { PROJECT_ENV_FILE } from '#/config';
import type { RunDefaults } from '#/shared';
import { checkLogin } from './check-login.ts';
import { CHECK_STATUS } from './constants.ts';
import type { CheckResult, DoctorDeps, DoctorFacts } from './types.ts';

interface FallbackSpec {
  readonly id: string;
  readonly label: string;
  readonly optional: boolean;
  readonly run: () => Promise<CheckResult>;
}

// Each fallback agent's login. A run skips an agent without one, so a missing login only warns.
export const fallbackSpecs = ({
  agent,
  defaults,
  deps,
  facts,
}: {
  agent: Agent;
  defaults: Partial<RunDefaults>;
  deps: DoctorDeps;
  facts: DoctorFacts;
}): readonly FallbackSpec[] => {
  const { paths, repo } = facts;
  return (defaults.agents ?? [])
    .filter((name) => name !== agent.name)
    .map((name) => {
      const id = `fallback-login-${name}`;
      const label = `Fallback ${name} login`;
      return {
        id,
        label,
        optional: true,
        run: async () => {
          const result = await checkLogin({
            ...deps,
            agent: agentNamed(name),
            projectEnvFile: repo === null ? null : join(repo, PROJECT_ENV_FILE),
            machineEnvFile: paths.envFile,
            hostEnv: facts.hostEnv,
            home: paths.home,
            now: facts.now,
          });
          return result.status === CHECK_STATUS.fail
            ? {
                ...result,
                id,
                label,
                status: CHECK_STATUS.warn,
                detail: `the fallback chain skips ${name}: ${result.detail}`,
              }
            : { ...result, id, label };
        },
      };
    });
};
