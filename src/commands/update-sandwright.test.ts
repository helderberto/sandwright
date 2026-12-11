import { updateSandwright } from './update-sandwright.ts';

interface Call {
  readonly command: string;
  readonly args: readonly string[];
}

const fakeRun = (answers: Readonly<Record<string, string>>) => {
  const calls: Call[] = [];
  const run = async ({ command, args }: Call) => {
    calls.splice(calls.length, 0, { command, args });
    return answers[[command, ...args].join(' ')] ?? '';
  };
  return { run, calls };
};

const lines = (calls: readonly Call[]) =>
  calls.map((call) => [call.command, ...call.args].join(' '));

const ON_MAIN = { 'git rev-parse --abbrev-ref HEAD': 'main' };

describe('updateSandwright', () => {
  it('pulls main, installs and rebuilds the dashboard', async () => {
    const { run, calls } = fakeRun({ ...ON_MAIN, 'git rev-parse HEAD': 'aaa' });
    const heads = ['aaa', 'bbb'];
    const result = await updateSandwright({
      run: async (call) =>
        call.args.join(' ') === 'rev-parse HEAD' ? (heads.shift() ?? '') : run(call),
      version: async () => '1.1.0',
    });

    expect(lines(calls)).toEqual([
      'git status --porcelain',
      'git rev-parse --abbrev-ref HEAD',
      'git pull --ff-only',
      'pnpm install --frozen-lockfile',
      'pnpm dashboard:build',
    ]);
    expect(result).toEqual({ status: 'updated', version: '1.1.0' });
  });

  it('stops at the pull when nothing new came in', async () => {
    const { run, calls } = fakeRun({ ...ON_MAIN, 'git rev-parse HEAD': 'aaa' });

    const result = await updateSandwright({ run, version: async () => '1.0.0' });

    expect(lines(calls)).not.toContain('pnpm dashboard:build');
    expect(result).toEqual({ status: 'current', version: '1.0.0' });
  });

  it('refuses a checkout with local changes', async () => {
    const { run, calls } = fakeRun({ ...ON_MAIN, 'git status --porcelain': ' M src/cli.ts' });

    const result = await updateSandwright({ run, version: async () => '1.0.0' });

    expect(result).toEqual({ status: 'refused', reason: 'it has local changes' });
    expect(lines(calls)).not.toContain('git pull --ff-only');
  });

  it('refuses a checkout on another branch', async () => {
    const { run } = fakeRun({ 'git rev-parse --abbrev-ref HEAD': 'feat/x' });

    const result = await updateSandwright({ run, version: async () => '1.0.0' });

    expect(result).toEqual({ status: 'refused', reason: 'it is on feat/x, not main' });
  });
});
