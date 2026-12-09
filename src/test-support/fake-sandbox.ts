import type { AgentRun, ExecResult, Sandbox, SandboxSession } from '#/runners';

const OK: ExecResult = { exitCode: 0, stdout: '', stderr: '' };

const DONE: AgentRun = { iterations: [{}], commits: [], stdout: '' };

// A sandbox that runs nothing: commands answer from a map, each agent pass answers from a list.
export const fakeSandbox = ({
  commands = {},
  passes = [DONE],
  asked = '',
}: {
  commands?: Readonly<Record<string, Partial<ExecResult>>>;
  passes?: readonly AgentRun[];
  asked?: string;
} = {}) => {
  const turns = new Map<'next', number>([['next', 0]]);
  const session = {
    exec: vi.fn<SandboxSession['exec']>(async (command) => ({
      ...OK,
      ...commands[command],
    })),
    run: vi.fn<SandboxSession['run']>(async () => {
      const turn = turns.get('next') ?? 0;
      turns.set('next', turn + 1);
      return passes[Math.min(turn, passes.length - 1)] ?? DONE;
    }),
    close: vi.fn<SandboxSession['close']>(async () => {}),
  };
  const sandbox = {
    create: vi.fn<Sandbox['create']>(async () => session),
    ask: vi.fn<Sandbox['ask']>(async () => asked),
  };
  return { sandbox, session };
};
