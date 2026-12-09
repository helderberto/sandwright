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
import { chosenSandbox } from './choose-sandbox.ts';
import { sandwrightSandbox } from './sandwright/index.ts';

type Secrets = Readonly<Record<string, string>>;

// Sandcastle is the sandbox, unless the job names sandwright's own. Each job brings its own agent.
const sandbox = chosenSandbox({ own: sandwrightSandbox, other: sandcastleSandbox });

const defaults = ({ job, secrets }: { job: Job; secrets: Secrets }) => ({
  sandbox,
  agent: agentNamed(job.agent),
  secrets,
});

export const createSandcastleAsker =
  (secrets: Secrets): Asker =>
  (request, signal) =>
    createAsker(defaults({ job: request.job, secrets }))(request, signal);

export const createSandcastlePreflight = (secrets: Secrets) =>
  createPreflight({ sandbox, secrets });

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

export { sandcastleSandbox, withRunLogin } from './sandcastle/index.ts';
export { sandwrightSandbox } from './sandwright/index.ts';
