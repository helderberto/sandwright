import { join } from 'node:path';
import { agentNamed, type Agent } from '#/agents';
import { PROJECT_ENV_FILE } from '#/config';
import { AGENT, type RunDefaults } from '#/shared';
import { checkClaude } from './check-claude.ts';
import { checkCodex } from './check-codex.ts';
import { checkLogin } from './check-login.ts';
import type { CheckResult, DoctorDeps, DoctorFacts } from './types.ts';

interface ReviewerSpec {
  readonly id: string;
  readonly label: string;
  readonly optional: boolean;
  readonly run: () => Promise<CheckResult>;
}

const cliCheck = ({ agent, deps }: { agent: Agent; deps: DoctorDeps }) =>
  agent.name === AGENT.codex ? checkCodex(deps) : checkClaude(deps);

// The reviewer's own agent needs its CLI and login too, when it is not the run's agent.
export const reviewerSpecs = ({
  agent,
  defaults,
  deps,
  facts,
}: {
  agent: Agent;
  // The run defaults the project and the machine settle on, the project's first.
  defaults: Partial<RunDefaults>;
  deps: DoctorDeps;
  facts: DoctorFacts;
}): readonly ReviewerSpec[] => {
  if (defaults.reviewAgent === undefined || defaults.review === false) {
    return [];
  }
  const reviewer = agentNamed(defaults.reviewAgent);
  if (reviewer.name === agent.name) {
    return [];
  }
  const { paths, repo } = facts;
  const cliId = `review-${reviewer.name === AGENT.codex ? 'codex' : 'claude'}`;
  return [
    {
      id: cliId,
      label: `Reviewer ${reviewer.name}`,
      optional: false,
      run: async () => ({
        ...(await cliCheck({ agent: reviewer, deps })),
        id: cliId,
        label: `Reviewer ${reviewer.name}`,
      }),
    },
    {
      id: 'review-login',
      label: 'Reviewer login',
      optional: false,
      run: async () => ({
        ...(await checkLogin({
          ...deps,
          agent: reviewer,
          projectEnvFile: repo === null ? null : join(repo, PROJECT_ENV_FILE),
          machineEnvFile: paths.envFile,
          hostEnv: facts.hostEnv,
          home: paths.home,
          now: facts.now,
        })),
        id: 'review-login',
        label: 'Reviewer login',
      }),
    },
  ];
};
