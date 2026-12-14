import type { Agent } from '#/agents';
import { activityOf, contextSizeOf, costOf, failureOf } from './opencode-line.ts';
import { hostsOf, keysOf, modelRefusal, PROVIDER_KEYS, PROVIDER_LABELS } from './providers.ts';

const quoted = (arg: string) => `'${arg.replaceAll("'", String.raw`'\''`)}'`;

// The reviewer reads only its prompt, so every tool is denied: any action, any resource.
// Ref: https://opencode.ai/docs/permissions/
const DENY_EVERY_TOOL = JSON.stringify({
  permissions: [{ action: '*', resource: '*', effect: 'deny' }],
});

// Claude's settings and plugin folders mean nothing to OpenCode, so only the model reaches it.
// `--standalone` gives the run a private server, so it never joins a shared background service.
// `--auto` approves what the config doesn't deny: the sandbox is the boundary.
// Ref: https://github.com/anomalyco/opencode/blob/v2.5.1/packages/cli/src/commands/commands.ts
export const opencode: Agent = {
  name: 'opencode',
  cli: {
    bin: 'opencode',
    label: 'OpenCode',
    installFix: 'install OpenCode: npm install -g @opencode/cli (https://opencode.ai/docs/)',
  },
  defaultModel: 'deepseek/deepseek-v4-pro',
  headless: ({ prompt, model }) => ({
    command: `opencode run --standalone --auto --archived --format json --model ${quoted(model)}`,
    stdin: prompt,
  }),
  // Without --format json, opencode run prints what the model says as text.
  reviewCommand: (model) =>
    `OPENCODE_CONFIG_CONTENT=${quoted(DENY_EVERY_TOOL)} opencode run --standalone --archived --model ${quoted(model)}`,
  parseLine: (line) => ({
    activity: activityOf(line),
    contextSize: contextSizeOf(line),
    costUsd: costOf(line),
    failure: failureOf(line),
    capped: null,
  }),
  // OpenCode keeps every session in one SQLite database, not a file per session, and
  // sandwright reads no OpenCode session id, so a pass has none to keep.
  keepSession: async () => {},
  networkHosts: hostsOf,
  // The update check and the model catalog fetch would call hosts the allowlist refuses.
  // Ref: https://github.com/anomalyco/opencode/blob/v2.5.1/services/site/src/docs/v1/content/cli.mdx
  sandboxEnv: () => ({ OPENCODE_DISABLE_AUTOUPDATE: '1', OPENCODE_DISABLE_MODELS_FETCH: '1' }),
  loginKeys: PROVIDER_KEYS,
  loginKeysFor: keysOf,
  modelRefusal,
  loginFiles: [],
  loginFix: (envFile) =>
    `put the key of your model's provider in ${envFile} (${PROVIDER_LABELS}), then chmod 600 it`,
};
