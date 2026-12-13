import { agentNamed } from '#/agents';
import type { Asker, Job, Runner, Updater } from '#/shared';
import {
  createAsker,
  createPreflight,
  createRunner,
  createUpdater,
  type Gates,
} from './pipeline/index.ts';
import { sandwrightSandbox } from './sandwright/index.ts';

type Secrets = Readonly<Record<string, string>>;

// Each job brings its own agent.
const defaults = ({ job, secrets }: { job: Job; secrets: Secrets }) => ({
  sandbox: sandwrightSandbox,
  agent: agentNamed(job.agent),
  secrets,
});

export const createJobAsker =
  (secrets: Secrets): Asker =>
  (request, signal) =>
    createAsker(defaults({ job: request.job, secrets }))(request, signal);

export const createJobPreflight = (secrets: Secrets) =>
  createPreflight({ sandbox: sandwrightSandbox, secrets });

// The check of main after a merge: a failure that only shows in parallel must still revert.
export const createMainPreflight = (secrets: Secrets) =>
  createPreflight({ sandbox: sandwrightSandbox, secrets, serialRerun: false });

export const createJobRunner =
  ({ secrets, gates }: { secrets: Secrets; gates: Gates }): Runner =>
  (job, context) =>
    createRunner({ ...defaults({ job, secrets }), gates })(job, context);

export const createJobUpdater =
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

export { withRunLogin } from './pipeline/index.ts';
export { sandwrightSandbox } from './sandwright/index.ts';
