import type { Agent } from '#/agents';
import type { Asker } from '#/shared';
import type { Sandbox } from '#/runners';
import { agentSettings } from './agent-settings.ts';

// One agent pass that answers a question. Resolves to what the agent printed.
export const createAsker =
  ({
    sandbox,
    agent,
    secrets,
  }: {
    sandbox: Sandbox;
    agent: Agent;
    secrets: Readonly<Record<string, string>>;
  }): Asker =>
  ({ job, prompt }, signal) =>
    sandbox.ask({ job, secrets, agent, settings: agentSettings(job), prompt, signal });
