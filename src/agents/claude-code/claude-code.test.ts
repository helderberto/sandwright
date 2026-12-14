import { claudeCode } from './claude-code.ts';

const toolUse = JSON.stringify({
  type: 'assistant',
  message: {
    usage: { input_tokens: 3, cache_read_input_tokens: 7 },
    content: [{ type: 'tool_use', name: 'Bash', input: { command: 'npm test' } }],
  },
});
const result = JSON.stringify({ type: 'result', total_cost_usd: 0.5 });
const settings = { extraArgs: ['--plugin-dir', '/skills'], config: { permissions: {} } };

describe('claudeCode', () => {
  it('is named claude-code', () => {
    expect(claudeCode.name).toBe('claude-code');
  });

  it('reaches the Anthropic API and its login', () => {
    expect(claudeCode.networkHosts('claude-opus-5-5')).toEqual([
      'api.anthropic.com',
      'console.anthropic.com',
    ]);
  });

  it('keeps its scratch folder in the sandbox private tmp, not the shared /tmp', () => {
    expect(claudeCode.sandboxEnv('/p/tmp')).toEqual({ CLAUDE_CODE_TMPDIR: '/p/tmp' });
  });

  it('starts headless with the prompt on stdin, the model, the settings and extra args', () => {
    expect(claudeCode.headless({ prompt: 'Fix it', model: 'claude-opus-5-5', settings })).toEqual({
      command:
        "claude --print --verbose --dangerously-skip-permissions --output-format stream-json --model 'claude-opus-5-5' '--settings' '{\"permissions\":{}}' '--plugin-dir' '/skills'",
      stdin: 'Fix it',
    });
  });

  it('leaves out --settings when the config is empty', () => {
    const { command } = claudeCode.headless({
      prompt: 'x',
      model: 'm',
      settings: { extraArgs: [], config: {} },
    });

    expect(command).not.toContain('--settings');
  });

  it('reads the step, context size and cost from a stream line', () => {
    expect(claudeCode.parseLine(toolUse)).toEqual({
      activity: 'Running npm test',
      contextSize: 10,
      costUsd: null,
      failure: null,
      capped: null,
    });
    expect(claudeCode.parseLine(result)).toEqual({
      activity: null,
      contextSize: null,
      costUsd: 0.5,
      failure: null,
      capped: null,
    });
  });

  it.each([
    ['error_max_turns', 'agent.maxTurns'],
    ['error_max_budget_usd', 'agent.maxBudgetUsd'],
  ])('names the cap a %s result hit', (subtype, cap) => {
    const line = JSON.stringify({ type: 'result', subtype, is_error: true });

    expect(claudeCode.parseLine(line).capped).toBe(cap);
  });

  it('logs in with an OAuth token or an API key', () => {
    expect(claudeCode.loginKeys).toEqual(['CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY']);
  });

  it('logs in the same way on any model, and refuses none', () => {
    expect(claudeCode.loginKeysFor('claude-sonnet-5-5')).toEqual(claudeCode.loginKeys);
    expect(claudeCode.modelRefusal('anything')).toBeNull();
  });

  it('reviews in print mode, with no tools and no MCP servers, quoting the model', () => {
    expect(claudeCode.reviewCommand('claude-sonnet-5-5')).toBe(
      "claude -p --model 'claude-sonnet-5-5' --tools '' --strict-mcp-config --output-format text",
    );
    expect(claudeCode.reviewCommand("x'; rm -rf /")).toContain("--model 'x'\\''; rm -rf /'");
  });
});
