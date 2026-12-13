import type { Agent } from '#/agents';
import { authStamp } from './auth-stamp.ts';
import { loginRefusal } from './login-refusal.ts';
import { activityOf, contextSizeOf, failureOf } from './codex-line.ts';

const LOGIN_KEYS = ['OPENAI_API_KEY'] as const;

const quoted = (arg: string) => `'${arg.replaceAll("'", String.raw`'\''`)}'`;

// Claude's settings and plugin folders mean nothing to Codex, so only the model reaches it.
export const codex: Agent = {
  name: 'codex',
  cli: {
    bin: 'codex',
    label: 'Codex',
    installFix: 'install Codex: npm install -g @openai/codex',
  },
  // Empty leaves the model to Codex's own config.
  defaultModel: '',
  headless: ({ prompt, model }) => ({
    command: `codex exec --json --dangerously-bypass-approvals-and-sandbox${model === '' ? '' : ` -m ${quoted(model)}`}`,
    stdin: prompt,
  }),
  // Without --json, codex prints its final message alone on stdout.
  reviewCommand: (model) =>
    `codex exec --sandbox read-only${model === '' ? '' : ` -m ${quoted(model)}`}`,
  // Codex reports tokens, never a price, so the cost stays unknown.
  parseLine: (line) => ({
    activity: activityOf(line),
    contextSize: contextSizeOf(line),
    costUsd: null,
    failure: failureOf(line),
  }),
  // sandwright reads no Codex session id yet, so a pass has none to keep.
  keepSession: async () => {},
  networkHosts: () => ['api.openai.com', 'auth.openai.com', 'chatgpt.com'],
  sandboxEnv: () => ({}),
  loginKeys: LOGIN_KEYS,
  loginKeysFor: () => LOGIN_KEYS,
  modelRefusal: () => null,
  loginFiles: [
    { path: '.codex/auth.json', name: 'ChatGPT plan login', refreshedAt: authStamp, loginRefusal },
  ],
  loginFix: (envFile) =>
    `run codex login (codex login --device-auth with no browser, then keep cli_auth_credentials_store = "file"), or put OPENAI_API_KEY=<key> in ${envFile} and chmod 600 it`,
  hasLogin: (env) => LOGIN_KEYS.some((key) => Boolean(env[key])),
};
