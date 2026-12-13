import { streamFacts } from './stream-facts.ts';

const line = (value: unknown) => JSON.stringify(value);

const assistant = (text: string, usage = { input_tokens: 10 }) =>
  line({ type: 'assistant', message: { content: [{ type: 'text', text }], usage } });

describe('streamFacts', () => {
  it('joins the assistant text of a Claude stream', () => {
    const facts = streamFacts([assistant('one'), assistant('two')]);

    expect(facts.text).toBe('one\ntwo');
  });

  it('reads the session and usage from the result line', () => {
    const facts = streamFacts([
      line({
        type: 'result',
        session_id: 's-1',
        usage: {
          input_tokens: 5,
          cache_creation_input_tokens: 3,
          cache_read_input_tokens: 2,
          output_tokens: 7,
        },
      }),
    ]);

    expect(facts.report.sessionId).toBe('s-1');
    expect(facts.report.usage).toEqual({
      inputTokens: 5,
      cacheCreationInputTokens: 3,
      cacheReadInputTokens: 2,
      outputTokens: 7,
    });
  });

  it('takes the last assistant message as the context window', () => {
    const facts = streamFacts([
      assistant('a', { input_tokens: 10 }),
      assistant('b', { input_tokens: 40 }),
    ]);

    expect(facts.report.contextWindow).toEqual({ tokens: 40 });
  });

  it('reads the text of an OpenCode text event, and none from its tool and step events', () => {
    const facts = streamFacts([
      line({ type: 'step_start', part: { type: 'step-start' } }),
      line({ type: 'tool_use', part: { type: 'tool', tool: 'shell', state: { output: 'noise' } } }),
      line({
        type: 'text',
        timestamp: 1,
        sessionID: 'ses_1',
        part: { type: 'text', text: 'done' },
      }),
      line({ type: 'step_finish', part: { type: 'step-finish', cost: 0.1 } }),
    ]);

    expect(facts.text).toBe('done');
  });

  it('reads the text of a Codex agent message and its usage', () => {
    const facts = streamFacts([
      line({ type: 'item.completed', item: { type: 'agent_message', text: 'done' } }),
      line({ type: 'turn.completed', usage: { input_tokens: 9, output_tokens: 4 } }),
    ]);

    expect(facts.text).toBe('done');
    expect(facts.report.usage).toEqual({
      inputTokens: 9,
      cacheCreationInputTokens: 0,
      cacheReadInputTokens: 0,
      outputTokens: 4,
    });
  });

  it('keeps a plain line as text and skips what is not an event', () => {
    const facts = streamFacts(['plain output', '']);

    expect(facts.text).toBe('plain output');
    expect(facts.report.sessionId).toBeUndefined();
    expect(facts.report.usage).toBeUndefined();
  });
});
