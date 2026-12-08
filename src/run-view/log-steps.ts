export type LogStep =
  | { readonly kind: 'status'; readonly text: string }
  | { readonly kind: 'agent'; readonly text: string }
  | {
      readonly kind: 'tool';
      readonly name: string;
      readonly args: string;
      readonly summary: string;
      readonly folded: boolean;
    }
  | {
      readonly kind: 'check';
      readonly command: string;
      readonly output: string;
      readonly exitCode: number | null;
    };

type Open =
  | { readonly kind: 'agent'; readonly lines: readonly string[] }
  | { readonly kind: 'tool'; readonly name: string; readonly lines: readonly string[] }
  | { readonly kind: 'check'; readonly command: string; readonly lines: readonly string[] };

interface State {
  readonly steps: readonly LogStep[];
  readonly open: Open | null;
}

export const WORKTREE_LABEL = '<worktree>';
const FOLD_CHARS = 100;

// Sandcastle logs a tool call as Name(args), for the tools it knows.
const TOOL_START = /^(Bash|WebSearch|WebFetch|Agent|Skill)\(/;
const CHECK_START = /^sandwright: check: (.*)$/;
const CHECK_EXIT = /^sandwright: exit (\d+): /;
const STATUS = /^(--- Run started: .* ---|Iteration \d+\/\d+)$/;

const toolStep = ({ name, lines }: { name: string; lines: readonly string[] }): LogStep => {
  const text = lines.join('\n').slice(name.length + 1);
  const args = text.endsWith(')') ? text.slice(0, -1) : text;
  const [first = ''] = args.split('\n');
  const folded = args.includes('\n') || args.length > FOLD_CHARS;
  const summary = first.length > FOLD_CHARS ? `${first.slice(0, FOLD_CHARS)}…` : first;
  return { kind: 'tool', name, args, summary, folded };
};

const close = (open: Open | null, exitCode: number | null = null): readonly LogStep[] => {
  if (open === null) {
    return [];
  }
  if (open.kind === 'tool') {
    return [toolStep(open)];
  }
  const text = open.lines.join('\n').trim();
  if (open.kind === 'check') {
    return [{ kind: 'check', command: open.command, output: text, exitCode }];
  }
  return text === '' ? [] : [{ kind: 'agent', text }];
};

const start = (state: State, line: string): State => {
  const tool = TOOL_START.exec(line);
  const check = CHECK_START.exec(line);
  const steps = [...state.steps, ...close(state.open)];
  if (tool !== null) {
    const open = { kind: 'tool', name: tool[1] ?? '', lines: [line] } as const;
    return line.endsWith(')') ? { steps: [...steps, ...close(open)], open: null } : { steps, open };
  }
  if (check !== null) {
    return { steps, open: { kind: 'check', command: check[1] ?? '', lines: [] } };
  }
  return { steps: [...steps, { kind: 'status', text: line }], open: null };
};

const step = (state: State, line: string): State => {
  const { open } = state;
  if (open?.kind === 'tool') {
    const lines = [...open.lines, line];
    return line.endsWith(')')
      ? { steps: [...state.steps, ...close({ ...open, lines })], open: null }
      : { ...state, open: { ...open, lines } };
  }
  if (open?.kind === 'check') {
    const exit = CHECK_EXIT.exec(line);
    return exit === null
      ? { ...state, open: { ...open, lines: [...open.lines, line] } }
      : { steps: [...state.steps, ...close(open, Number(exit[1]))], open: null };
  }
  if (TOOL_START.test(line) || CHECK_START.test(line) || STATUS.test(line)) {
    return start(state, line);
  }
  return { ...state, open: { kind: 'agent', lines: [...(open?.lines ?? []), line] } };
};

// The log as steps a person reads: agent text, tool calls, check results and progress.
export const logSteps = ({
  lines,
  worktree,
}: {
  readonly lines: readonly string[];
  readonly worktree: string;
}): readonly LogStep[] => {
  const shorten = (line: string) => line.replaceAll(worktree, WORKTREE_LABEL);
  const end = lines.map(shorten).reduce(step, { steps: [], open: null });
  return [...end.steps, ...close(end.open)];
};
