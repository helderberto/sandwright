import { redact } from '#/shared';

const MAX_CHARS = 120;
const NO_MESSAGE = 'Codex reported an error';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown) => (typeof value === 'string' ? value : '');

const firstLine = (value: string) => value.split('\n').find((line) => line.trim() !== '') ?? '';

const parse = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

const paths = (changes: unknown) =>
  (Array.isArray(changes) ? changes : [])
    .map((change) => (isObject(change) ? text(change.path) : ''))
    .filter((path) => path !== '')
    .join(', ');

// What a thread item says about the agent's work. A command reads when it starts, a patch when
// it finishes, since Codex emits file changes only once.
const itemStep = ({ item, phase }: { item: Fields; phase: 'started' | 'completed' }) => {
  if (item.type === 'command_execution' && phase === 'started') {
    return `Running ${firstLine(text(item.command))}`;
  }
  if (item.type === 'file_change' && phase === 'completed') {
    return `Editing ${paths(item.changes)}`;
  }
  if (item.type === 'mcp_tool_call' && phase === 'started') {
    return `Using ${text(item.server)}/${text(item.tool)}`;
  }
  if (item.type === 'web_search' && phase === 'started') {
    return `Searching ${text(item.query)}`;
  }
  if (item.type === 'agent_message' && phase === 'completed') {
    return firstLine(text(item.text));
  }
  return '';
};

const shorten = (step: string) =>
  step.length > MAX_CHARS ? `${step.slice(0, MAX_CHARS - 1)}…` : step;

// One line saying what Codex is doing, from a line of `codex exec --json`. Null when it says nothing new.
export const activityOf = (line: string): string | null => {
  const event = parse(line);
  if (!isObject(event) || !isObject(event.item)) {
    return null;
  }
  const phase = event.type === 'item.started' ? 'started' : 'completed';
  if (event.type !== 'item.started' && event.type !== 'item.completed') {
    return null;
  }
  const step = itemStep({ item: event.item, phase }).trim();
  return step === '' ? null : shorten(redact(step));
};

// The input tokens a finished turn used, cached ones included. Codex counts them in input_tokens.
export const contextSizeOf = (line: string): number | null => {
  const event = parse(line);
  if (!isObject(event) || event.type !== 'turn.completed' || !isObject(event.usage)) {
    return null;
  }
  return typeof event.usage.input_tokens === 'number' ? event.usage.input_tokens : null;
};

// Why Codex says the turn failed. `codex exec --json` can report it and still exit 0.
export const failureOf = (line: string): string | null => {
  const event = parse(line);
  if (!isObject(event)) {
    return null;
  }
  if (event.type === 'turn.failed') {
    const message = isObject(event.error) ? text(event.error.message) : '';
    return message === '' ? NO_MESSAGE : message;
  }
  if (event.type === 'error') {
    return text(event.message) === '' ? NO_MESSAGE : text(event.message);
  }
  return null;
};
