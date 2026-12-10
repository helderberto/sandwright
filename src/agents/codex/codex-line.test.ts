import { activityOf, contextSizeOf, failureOf } from './codex-line.ts';

const started = (item: object) => JSON.stringify({ type: 'item.started', item });
const completed = (item: object) => JSON.stringify({ type: 'item.completed', item });

describe('activityOf', () => {
  it('says which command is starting', () => {
    const line = started({
      id: 'item_1',
      type: 'command_execution',
      command: 'npm test\nnpm run lint',
      aggregated_output: '',
      exit_code: null,
      status: 'in_progress',
    });

    expect(activityOf(line)).toBe('Running npm test');
  });

  it('says which files a patch changed', () => {
    const line = completed({
      id: 'item_2',
      type: 'file_change',
      changes: [
        { path: 'src/a.ts', kind: 'update' },
        { path: 'src/b.ts', kind: 'add' },
      ],
      status: 'completed',
    });

    expect(activityOf(line)).toBe('Editing src/a.ts, src/b.ts');
  });

  it('takes the first line of the agent message', () => {
    const line = completed({ id: 'item_3', type: 'agent_message', text: 'Done.\nAll green.' });

    expect(activityOf(line)).toBe('Done.');
  });

  it('names an MCP tool and a web search', () => {
    const mcp = started({ id: 'i', type: 'mcp_tool_call', server: 'gh', tool: 'pr' });
    const search = started({ id: 'j', type: 'web_search', query: 'vitest globals' });

    expect(activityOf(mcp)).toBe('Using gh/pr');
    expect(activityOf(search)).toBe('Searching vitest globals');
  });

  it('leaves out a finished command, reasoning, and lines that are not events', () => {
    const done = completed({ id: 'i', type: 'command_execution', command: 'ls' });
    const reasoning = completed({ id: 'r', type: 'reasoning', text: 'thinking' });

    expect(activityOf(done)).toBeNull();
    expect(activityOf(reasoning)).toBeNull();
    expect(activityOf('not json')).toBeNull();
    expect(activityOf('{"type":"turn.started"}')).toBeNull();
  });

  it('redacts a secret in a command', () => {
    const key = ['sk', 'live', 'f'.repeat(24)].join('_');
    const line = started({ id: 'i', type: 'command_execution', command: `curl -u ${key} x` });

    expect(activityOf(line)).not.toContain(key);
  });
});

describe('contextSizeOf', () => {
  it('is the input tokens a finished turn used', () => {
    const line = JSON.stringify({
      type: 'turn.completed',
      usage: { input_tokens: 24763, cached_input_tokens: 24448, output_tokens: 122 },
    });

    expect(contextSizeOf(line)).toBe(24763);
  });

  it('is null for any other line', () => {
    expect(contextSizeOf('{"type":"turn.started"}')).toBeNull();
    expect(contextSizeOf('nope')).toBeNull();
  });
});

describe('failureOf', () => {
  it("is Codex's message for a failed turn", () => {
    const line = JSON.stringify({ type: 'turn.failed', error: { message: 'rate limited' } });

    expect(failureOf(line)).toBe('rate limited');
  });

  it("is Codex's message for an error event", () => {
    expect(failureOf(JSON.stringify({ type: 'error', message: 'stream broke' }))).toBe(
      'stream broke',
    );
  });

  it('says so when the event carries no message', () => {
    expect(failureOf('{"type":"error"}')).toBe('Codex reported an error');
  });

  it('is null for any other line', () => {
    expect(failureOf('{"type":"turn.started"}')).toBeNull();
    expect(failureOf('nope')).toBeNull();
  });
});
