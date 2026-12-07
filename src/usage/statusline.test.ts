import { statusline } from './statusline.ts';

const now = new Date('2026-12-07T15:00:00.000Z');

const stdin = JSON.stringify({
  session_id: 'abc',
  rate_limits: {
    five_hour: { used_percentage: 62.4, resets_at: 1796666400 },
    seven_day: { used_percentage: 30, resets_at: 1797238800 },
  },
});

const deps = () => ({
  writeUsage: vi.fn(async () => {}),
  runThen: vi.fn(async () => 'my line\n'),
});

describe('statusline', () => {
  it('records the plan usage from stdin and prints it', async () => {
    const fakes = deps();

    await expect(statusline({ argv: [], stdin, now, ...fakes })).resolves.toBe('5h 62% · week 30%');
    expect(fakes.writeUsage).toHaveBeenCalledWith({
      recordedAt: '2026-12-07T15:00:00.000Z',
      fiveHour: { usedPercentage: 62.4, resetsAt: '2026-12-07T18:00:00.000Z' },
      sevenDay: { usedPercentage: 30, resetsAt: '2026-12-14T09:00:00.000Z' },
    });
    expect(fakes.runThen).not.toHaveBeenCalled();
  });

  it('prints only the windows it got', async () => {
    const input = JSON.stringify({
      rate_limits: { seven_day: { used_percentage: 30, resets_at: 1797238800 } },
    });
    await expect(statusline({ argv: [], stdin: input, now, ...deps() })).resolves.toBe('week 30%');
  });

  it.each([
    ['no rate limits', JSON.stringify({ session_id: 'abc' })],
    ['input that is not JSON', 'nope'],
  ])('records nothing with %s', async (_, input) => {
    const fakes = deps();

    await expect(statusline({ argv: [], stdin: input, now, ...fakes })).resolves.toBe(
      'no plan usage yet',
    );
    expect(fakes.writeUsage).not.toHaveBeenCalled();
  });

  it('passes the same stdin to the --then command and prints its output instead', async () => {
    const fakes = deps();

    await expect(
      statusline({ argv: ['--then', 'my-statusline --short'], stdin, now, ...fakes }),
    ).resolves.toBe('my line\n');
    expect(fakes.runThen).toHaveBeenCalledWith({ command: 'my-statusline --short', stdin });
    expect(fakes.writeUsage).toHaveBeenCalled();
  });

  it('still runs --then when recording fails', async () => {
    const fakes = { ...deps(), writeUsage: vi.fn(async () => Promise.reject(new Error('EACCES'))) };

    await expect(statusline({ argv: ['--then', 'x'], stdin, now, ...fakes })).resolves.toBe(
      'my line\n',
    );
  });

  it('refuses --then without a command', async () => {
    await expect(statusline({ argv: ['--then'], stdin, now, ...deps() })).rejects.toThrow(
      '--then needs a command',
    );
  });
});
