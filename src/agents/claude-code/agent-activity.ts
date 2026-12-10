import { redact } from '#/shared';

const MAX_CHARS = 120;
const CHECK_LINE = /^sandwright: check: (.+)$/;
const WORKTREE_PREFIX = /^.*\/\.(?:sandwright|sandcastle)\/worktrees\/[^/]+\//;
const EDIT_TOOLS: readonly string[] = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown) => (typeof value === 'string' ? value : '');

const firstLine = (value: string) => value.split('\n').find((line) => line.trim() !== '') ?? '';

const path = (input: Fields) =>
  text(input.file_path ?? input.notebook_path).replace(WORKTREE_PREFIX, '');

const toolStep = ({ name, input }: { name: string; input: Fields }) => {
  if (EDIT_TOOLS.includes(name)) {
    return `Editing ${path(input)}`;
  }
  if (name === 'Read') {
    return `Reading ${path(input)}`;
  }
  if (name === 'Bash') {
    return `Running ${firstLine(text(input.command))}`;
  }
  if (name === 'Grep' || name === 'Glob') {
    return `Searching ${text(input.pattern)}`;
  }
  return `Using ${name}`;
};

const blockStep = (block: unknown): string | null => {
  if (!isObject(block)) {
    return null;
  }
  if (block.type === 'text') {
    return firstLine(text(block.text)) || null;
  }
  if (block.type === 'tool_use' && typeof block.name === 'string') {
    return toolStep({ name: block.name, input: isObject(block.input) ? block.input : {} });
  }
  return null;
};

const parse = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

const agentStep = (line: string) => {
  const event = parse(line);
  if (!isObject(event) || event.type !== 'assistant' || !isObject(event.message)) {
    return null;
  }
  const { content } = event.message;
  const steps = Array.isArray(content) ? content.map(blockStep) : [];
  return steps.findLast((step) => step !== null) ?? null;
};

const shorten = (step: string) =>
  step.length > MAX_CHARS ? `${step.slice(0, MAX_CHARS - 1)}…` : step;

// One line saying what the agent is doing, from a line of its stream-json output or the log.
// Null when the line says nothing new, such as a tool's result.
export const activityOf = (line: string): string | null => {
  const check = CHECK_LINE.exec(line);
  const step = check === null ? agentStep(line) : `Checking ${check[1] ?? ''}`;
  return step === null ? null : shorten(redact(step.trim()));
};
