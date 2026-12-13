import { contextSizeOf } from '#/agents';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const count = (value: unknown) => (typeof value === 'number' ? value : 0);

const parse = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

export interface IterationReport {
  readonly sessionId?: string;
  readonly usage?: {
    readonly inputTokens: number;
    readonly cacheCreationInputTokens: number;
    readonly cacheReadInputTokens: number;
    readonly outputTokens: number;
  };
  readonly contextWindow?: { readonly tokens: number };
}

export interface IterationFacts {
  // What the agent said, for the completion signal and the pass's parsers.
  readonly text: string;
  readonly report: IterationReport;
}

const textBlocks = (event: Fields): readonly string[] => {
  if (event.type === 'assistant' && isObject(event.message)) {
    const { content } = event.message;
    return (Array.isArray(content) ? content : []).flatMap((block: unknown) =>
      isObject(block) && block.type === 'text' && typeof block.text === 'string'
        ? [block.text]
        : [],
    );
  }
  if (event.type === 'text' && isObject(event.part)) {
    return typeof event.part.text === 'string' ? [event.part.text] : [];
  }
  if (event.type === 'item.completed' && isObject(event.item)) {
    return event.item.type === 'agent_message' && typeof event.item.text === 'string'
      ? [event.item.text]
      : [];
  }
  return [];
};

const usageOf = (event: Fields) =>
  (event.type === 'result' || event.type === 'turn.completed') && isObject(event.usage)
    ? {
        inputTokens: count(event.usage.input_tokens),
        cacheCreationInputTokens: count(event.usage.cache_creation_input_tokens),
        cacheReadInputTokens: count(event.usage.cache_read_input_tokens),
        outputTokens: count(event.usage.output_tokens),
      }
    : undefined;

// What one iteration's stream says: the agent's text, its session, token usage and last context.
// Understands Claude Code's stream-json, Codex's --json and OpenCode's --format json; a line it can't read counts as text.
export const streamFacts = (lines: readonly string[]): IterationFacts => {
  const parsed = lines.map((line) => ({ line, event: parse(line) }));
  const text = parsed
    .flatMap(({ line, event }) => (isObject(event) ? textBlocks(event) : line === '' ? [] : [line]))
    .join('\n');
  const events = parsed.flatMap(({ event }) => (isObject(event) ? [event] : []));
  const sessionId = events.findLast((event) => typeof event.session_id === 'string')?.session_id;
  const usage = events.map(usageOf).findLast((found) => found !== undefined);
  const context = parsed
    .map(({ line }) => contextSizeOf(line))
    .findLast((size): size is number => size !== null);
  return {
    text,
    report: {
      ...(typeof sessionId === 'string' ? { sessionId } : {}),
      ...(usage === undefined ? {} : { usage }),
      ...(context === undefined ? {} : { contextWindow: { tokens: context } }),
    },
  };
};
