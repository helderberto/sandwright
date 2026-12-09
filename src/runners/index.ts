import { claudeCode } from '#/agents';
import {
  createAsker,
  createPreflight,
  createRunner,
  createUpdater,
  sandcastleSandbox,
} from './sandcastle/index.ts';

type Secrets = Readonly<Record<string, string>>;

// Sandcastle is the sandbox and Claude Code the agent, until others join.
const defaults = (secrets: Secrets) => ({ sandbox: sandcastleSandbox, agent: claudeCode, secrets });

export const createSandcastleAsker = (secrets: Secrets) => createAsker(defaults(secrets));

export const createSandcastlePreflight = (secrets: Secrets) =>
  createPreflight({ sandbox: sandcastleSandbox, secrets });

export const createSandcastleRunner = (secrets: Secrets) => createRunner(defaults(secrets));

export const createSandcastleUpdater = (secrets: Secrets) => createUpdater(defaults(secrets));

export type {
  AgentRun,
  AskRequest,
  ExecResult,
  PassRequest,
  Sandbox,
  SandboxSession,
  SandboxSpec,
} from './sandbox-types.ts';
