import { agentNamed } from '#/agents';
import type { Asker, Job, Runner, Updater } from '#/shared';
import {
  createAsker,
  createPreflight,
  createRunner,
  createUpdater,
  sandcastleSandbox,
  type Gates,
} from './sandcastle/index.ts';

type Secrets = Readonly<Record<string, string>>;

// Sandcastle is the sandbox. Each job brings its own agent.
const defaults = ({ job, secrets }: { job: Job; secrets: Secrets }) => ({
  sandbox: sandcastleSandbox,
  agent: agentNamed(job.agent),
  secrets,
});

export const createSandcastleAsker =
  (secrets: Secrets): Asker =>
  (request, signal) =>
    createAsker(defaults({ job: request.job, secrets }))(request, signal);

export const createSandcastlePreflight = (secrets: Secrets) =>
  createPreflight({ sandbox: sandcastleSandbox, secrets });

export const createSandcastleRunner =
  ({ secrets, gates }: { secrets: Secrets; gates: Gates }): Runner =>
  (job, context) =>
    createRunner({ ...defaults({ job, secrets }), gates })(job, context);

export const createSandcastleUpdater =
  (secrets: Secrets): Updater =>
  (request, signal) =>
    createUpdater(defaults({ job: request.job, secrets }))(request, signal);

export type { Gates };

export type {
  AgentRun,
  AskRequest,
  ExecResult,
  PassRequest,
  Sandbox,
  SandboxSession,
  SandboxSpec,
} from './sandbox-types.ts';

export { sandcastleSandbox } from './sandcastle/index.ts';
