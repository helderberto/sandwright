import { updateSession } from './update-session.ts';

const job = { checks: ['npm test'], maxIterations: 4 };

const sandboxOf = () => ({
  exec: vi.fn(async () => ({ exitCode: 1, stdout: 'out\n', stderr: 'err\n' })),
  pass: vi.fn(async () => {}),
});

describe('updateSession', () => {
  it("runs a command in the sandbox, with its output and stderr, and logs it to the run's log", async () => {
    const sandbox = sandboxOf();
    const log = vi.fn(async () => {});
    const session = updateSession({
      sandbox,
      run: { job, task: 'Sort.', base: 'origin/main', log },
    });

    await expect(session.exec('npm test')).resolves.toEqual({ exitCode: 1, output: 'out\nerr\n' });
    expect(log).toHaveBeenCalledWith('\nsandwright: origin/main moved: npm test\n');
    expect(log).toHaveBeenCalledWith('out\nerr\n\nsandwright: exit 1: npm test\n');
  });

  it('gives the agent one pass, within its iterations, with a prompt saying main moved', async () => {
    const sandbox = sandboxOf();
    const session = updateSession({
      sandbox,
      run: { job, task: 'Sort.', base: 'origin/main', log: vi.fn(async () => {}) },
    });

    await session.fix({ conflicts: ['src/a.ts'] });

    expect(sandbox.pass).toHaveBeenCalledOnce();
    expect(sandbox.pass).toHaveBeenCalledWith({
      prompt: expect.stringContaining('## `origin/main` moved'),
      maxIterations: 4,
    });
  });
});
