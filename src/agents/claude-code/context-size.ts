type Fields = Readonly<Record<string, unknown>>;

export const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const count = (value: unknown) => (typeof value === 'number' ? value : 0);

export const parseLine = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

// The agent's context after one message: its input tokens, cached and uncached, from a line of
// Claude Code's stream-json. Null for any other line, and for a subagent's, which has its own.
export const contextSizeOf = (line: string): number | null => {
  const event = parseLine(line);
  if (
    !isObject(event) ||
    event.type !== 'assistant' ||
    typeof event.parent_tool_use_id === 'string'
  ) {
    return null;
  }
  const usage = isObject(event.message) ? event.message.usage : null;
  if (!isObject(usage) || typeof usage.input_tokens !== 'number') {
    return null;
  }
  return (
    usage.input_tokens +
    count(usage.cache_creation_input_tokens) +
    count(usage.cache_read_input_tokens)
  );
};
