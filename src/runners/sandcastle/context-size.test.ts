import { contextSizeOf } from './context-size.ts';

const assistant = (usage: Record<string, number>, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text: 'Hi' }], usage },
    parent_tool_use_id: null,
    ...extra,
  });

describe('contextSizeOf', () => {
  it("reads a Claude Code message's input tokens, cached tokens included", () => {
    const line = assistant({
      input_tokens: 12,
      cache_creation_input_tokens: 3000,
      cache_read_input_tokens: 90_000,
      output_tokens: 400,
    });

    expect(contextSizeOf(line)).toBe(93_012);
  });

  it('reads a message without cache fields', () => {
    expect(contextSizeOf(assistant({ input_tokens: 500, output_tokens: 10 }))).toBe(500);
  });

  it.each([
    ['not JSON', 'Running npm test'],
    ['a tool result', JSON.stringify({ type: 'user', message: { content: [] } })],
    [
      'an assistant message without usage',
      JSON.stringify({ type: 'assistant', message: { content: [] } }),
    ],
    ['the final result', JSON.stringify({ type: 'result', usage: { input_tokens: 9 } })],
    [
      "a subagent's message, which has its own context",
      assistant({ input_tokens: 80_000 }, { parent_tool_use_id: 'toolu_1' }),
    ],
  ])('ignores %s', (_, line) => {
    expect(contextSizeOf(line)).toBeNull();
  });
});
