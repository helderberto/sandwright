import { redact } from '#/shared';

const MAX_CHARS = 120;
const NO_MESSAGE = 'OpenCode reported an error';

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOf = (value: unknown) => (typeof value === 'string' ? value : '');

const firstLine = (value: string) => value.split('\n').find((line) => line.trim() !== '') ?? '';

const parse = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

const partOf = (event: unknown) => (isObject(event) && isObject(event.part) ? event.part : null);

// What a finished tool call did, from the tool's name and its input.
const toolStep = ({ tool, input }: { tool: string; input: Fields }) => {
  if (tool === 'shell') {
    return `Running ${firstLine(textOf(input.command))}`;
  }
  if (tool === 'edit' || tool === 'write') {
    return `Editing ${textOf(input.path)}`;
  }
  if (tool === 'read') {
    return `Reading ${textOf(input.path)}`;
  }
  if (tool === 'grep' || tool === 'glob') {
    return `Searching ${textOf(input.pattern)}`;
  }
  if (tool === 'webfetch') {
    return `Fetching ${textOf(input.url)}`;
  }
  return `Using ${tool}`;
};

const stepOf = (event: unknown) => {
  const part = partOf(event);
  if (part === null || !isObject(event)) {
    return '';
  }
  if (event.type === 'text') {
    return firstLine(textOf(part.text));
  }
  if (event.type === 'tool_use' && isObject(part.state)) {
    return toolStep({
      tool: textOf(part.tool),
      input: isObject(part.state.input) ? part.state.input : {},
    });
  }
  return '';
};

const shorten = (step: string) =>
  step.length > MAX_CHARS ? `${step.slice(0, MAX_CHARS - 1)}…` : step;

// One line saying what OpenCode is doing, from a line of `opencode run --format json`. Null when it says nothing new.
export const activityOf = (line: string): string | null => {
  const step = stepOf(parse(line)).trim();
  return step === '' ? null : shorten(redact(step));
};

const finishedStep = (line: string) => {
  const event = parse(line);
  return isObject(event) && event.type === 'step_finish' ? partOf(event) : null;
};

const count = (value: unknown) => (typeof value === 'number' ? value : 0);

// The input tokens a finished step used, cached ones included. OpenCode counts them apart from input.
export const contextSizeOf = (line: string): number | null => {
  const tokens = finishedStep(line)?.tokens;
  if (!isObject(tokens) || typeof tokens.input !== 'number') {
    return null;
  }
  const cache = isObject(tokens.cache) ? tokens.cache : {};
  return tokens.input + count(cache.read) + count(cache.write);
};

// One step's cost in dollars, which OpenCode prices from the model's list price. A pass sums its steps.
export const costOf = (line: string): number | null => {
  const cost = finishedStep(line)?.cost;
  return typeof cost === 'number' ? cost : null;
};

// Why OpenCode says the run failed. It reports an error event and can still exit 0.
export const failureOf = (line: string): string | null => {
  const event = parse(line);
  if (!isObject(event) || event.type !== 'error') {
    return null;
  }
  const message = isObject(event.error) ? textOf(event.error.message) : '';
  return message === '' ? NO_MESSAGE : message;
};
