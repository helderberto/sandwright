import type { Agent } from '#/agents';

const LOGIN_KEYS = ['OPENAI_API_KEY'] as const;

const quoted = (arg: string) => `'${arg.replaceAll("'", String.raw`'\''`)}'`;

// Claude's settings and plugin folders mean nothing to Codex, so only the model reaches it.
export const codex: Agent = {
  name: 'codex',
  defaultModel: 'gpt-5.1-codex-max',
  headless: ({ prompt, model }) => ({
    command: `codex exec --json --dangerously-bypass-approvals-and-sandbox -m ${quoted(model)}`,
    stdin: prompt,
  }),
  parseLine: () => ({ activity: null, contextSize: null, costUsd: null }),
  // Sandcastle reports no Codex session id yet, so a pass has none to keep.
  keepSession: async () => {},
  loginKeys: LOGIN_KEYS,
  loginFix: (envFile) => `put OPENAI_API_KEY=<key> in ${envFile}, then chmod 600 it`,
  hasLogin: (env) => LOGIN_KEYS.some((key) => Boolean(env[key])),
};
