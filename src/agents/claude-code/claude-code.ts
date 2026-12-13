import type { Agent } from '#/agents';
import { activityOf } from './agent-activity.ts';
import { contextSizeOf } from './context-size.ts';
import { costOf } from './cost-of.ts';
import { keepSession } from './keep-session.ts';

const LOGIN_KEYS = ['CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY'] as const;

const quoted = (arg: string) => `'${arg.replaceAll("'", String.raw`'\''`)}'`;

const withSpace = (args: readonly string[]) => args.map((arg) => ` ${quoted(arg)}`).join('');

export const claudeCode: Agent = {
  name: 'claude-code',
  cli: {
    bin: 'claude',
    label: 'Claude Code',
    installFix: 'install Claude Code: https://docs.claude.com/en/docs/claude-code',
  },
  defaultModel: 'claude-opus-5-5',
  headless: ({ prompt, model, settings }) => {
    const json = JSON.stringify(settings.config);
    const config = json === '{}' ? [] : ['--settings', json];
    return {
      command: `claude --print --verbose --dangerously-skip-permissions --output-format stream-json --model ${quoted(model)}${withSpace(config)}${withSpace(settings.extraArgs)}`,
      stdin: prompt,
    };
  },
  reviewCommand: (model) =>
    `claude -p --model ${quoted(model)} --tools '' --strict-mcp-config --output-format text`,
  parseLine: (line) => ({
    activity: activityOf(line),
    contextSize: contextSizeOf(line),
    costUsd: costOf(line),
    failure: null,
  }),
  networkHosts: () => ['api.anthropic.com', 'console.anthropic.com'],
  sandboxEnv: (tmp) => ({ CLAUDE_CODE_TMPDIR: tmp }),
  loginKeys: LOGIN_KEYS,
  loginKeysFor: () => LOGIN_KEYS,
  modelRefusal: () => null,
  loginFiles: [],
  loginFix: (envFile) =>
    `run claude setup-token, put CLAUDE_CODE_OAUTH_TOKEN=<token> in ${envFile}, then chmod 600 it`,
  keepSession,
  hasLogin: (env) => LOGIN_KEYS.some((key) => Boolean(env[key])),
};
