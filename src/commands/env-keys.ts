import { agentNamed } from '#/agents';
import { AGENTS } from '#/shared';

// For briefs that call gh themselves, whichever agent runs.
export const GITHUB_KEYS = ['GH_TOKEN'] as const;

// Every key a run could hold a secret in, whatever the agent and its model: for masking.
export const ENV_KEYS = [...AGENTS.flatMap((name) => agentNamed(name).loginKeys), ...GITHUB_KEYS];
