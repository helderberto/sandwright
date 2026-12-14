import { healthCommand } from './health-command.ts';
import { machineReadiness } from './machine-readiness.ts';

vi.mock('./machine-readiness.ts', () => ({ machineReadiness: vi.fn() }));

const passing = { name: 'gh', ok: true, reason: 'signed in' };
const failing = { name: 'sandbox', ok: false, reason: 'not ready' };

const run = async (argv: string[], checks: readonly (typeof passing)[]) => {
  vi.mocked(machineReadiness).mockResolvedValue({
    ok: checks.every(({ ok }) => ok),
    checks,
  });
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  const code = await healthCommand(argv);
  return { code, output: log.mock.calls.map((call) => String(call[0])).join('\n') };
};

describe('healthCommand', () => {
  it('exits 0 and prints each check when all pass', async () => {
    const { code, output } = await run([], [passing]);

    expect(code).toBe(0);
    expect(output).toContain('gh');
    expect(output).toContain('signed in');
  });

  it('exits 1 and prints each check when one fails', async () => {
    const { code, output } = await run([], [passing, failing]);

    expect(code).toBe(1);
    expect(output).toContain('sandbox');
    expect(output).toContain('not ready');
  });

  it('prints JSON with --json', async () => {
    const { output } = await run(['--json'], [failing]);

    expect(JSON.parse(output)).toEqual({ ok: false, checks: [failing] });
  });

  it('refuses an unknown option', async () => {
    await expect(healthCommand(['--nope'])).rejects.toThrow('Unknown health option: --nope');
  });
});
