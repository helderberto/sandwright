import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Job } from '#/shared';
import { fakeSandbox, it } from '#/test-support';
import { createPreflight } from './preflight.ts';

const VITEST = JSON.stringify({ devDependencies: { vitest: '^3' } });
const FAILING = ' FAIL  |integration| src/cli.integration.test.ts > cli\n';

const jobWith = ({ checks, dir }: { checks: readonly string[]; dir: string }) =>
  ({ name: 'p', branch: 'sandwright/p-s1', logPath: join(dir, 'p.log'), checks }) as Job;

describe('createPreflight', () => {
  it('runs the checks in a sandbox for the job, then tears it down', async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox();
    const job = jobWith({ checks: ['npm run lint', 'npm test'], dir: tempDir });

    const failure = await createPreflight({ sandbox, secrets: { TOKEN: 'x' } })(
      job,
      new AbortController().signal,
    );

    expect(failure).toBeNull();
    expect(sandbox.create).toHaveBeenCalledWith({ job, secrets: { TOKEN: 'x' } });
    expect(session.exec.mock.calls.map(([command]) => command)).toEqual([
      'npm run lint',
      'npm test',
    ]);
    expect(session.close).toHaveBeenCalledOnce();
  });

  it('stops at the first failing check, logs it and still tears the sandbox down', async ({
    tempDir,
  }) => {
    const { sandbox, session } = fakeSandbox({
      commands: { 'npm run lint': { exitCode: 1, stdout: 'bad' } },
    });

    const failure = await createPreflight({ sandbox, secrets: {} })(
      jobWith({ checks: ['npm run lint', 'npm test'], dir: tempDir }),
      new AbortController().signal,
    );

    expect(failure).toEqual({ command: 'npm run lint', output: 'bad' });
    expect(session.exec).toHaveBeenCalledOnce();
    expect(session.close).toHaveBeenCalledOnce();
    expect(await readFile(join(tempDir, 'p.log'), 'utf8')).toContain('sandwright: preflight');
  });

  it('passes a failing test file that passes when it reruns serially', async ({ tempDir }) => {
    const rerun = "npm exec -- vitest run --no-file-parallelism 'src/cli.integration.test.ts'";
    const { sandbox, session } = fakeSandbox({
      commands: {
        'npm test': { exitCode: 1, stdout: FAILING },
        'cat package.json': { stdout: VITEST },
        [rerun]: { exitCode: 0, stdout: 'ok' },
      },
    });

    const failure = await createPreflight({ sandbox, secrets: {} })(
      jobWith({ checks: ['npm test'], dir: tempDir }),
      new AbortController().signal,
    );

    expect(failure).toBeNull();
    expect(session.exec.mock.calls.map(([command]) => command)).toEqual([
      'npm test',
      'cat package.json',
      rerun,
    ]);
  });

  it('fails at once when the project does not depend on vitest', async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox({
      commands: {
        'npm test': { exitCode: 1, stdout: FAILING },
        'cat package.json': { stdout: JSON.stringify({ devDependencies: { jest: '^29' } }) },
      },
    });

    const failure = await createPreflight({ sandbox, secrets: {} })(
      jobWith({ checks: ['npm test'], dir: tempDir }),
      new AbortController().signal,
    );

    expect(failure).toEqual({ command: 'npm test', output: FAILING });
    expect(session.exec.mock.calls.map(([command]) => command)).not.toContainEqual(
      expect.stringContaining('vitest'),
    );
  });

  it('never reruns serially when asked not to', async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox({
      commands: {
        'npm test': { exitCode: 1, stdout: FAILING },
        'cat package.json': { stdout: VITEST },
      },
    });

    const failure = await createPreflight({ sandbox, secrets: {}, serialRerun: false })(
      jobWith({ checks: ['npm test'], dir: tempDir }),
      new AbortController().signal,
    );

    expect(failure).toEqual({ command: 'npm test', output: FAILING });
    expect(session.exec.mock.calls.map(([command]) => command)).toEqual(['npm test']);
  });

  it("writes a check's output to the log while it runs", async ({ tempDir }) => {
    const { sandbox, session } = fakeSandbox();
    session.exec.mockImplementation(async (_command, options) => {
      options?.onLine?.('3 files done');
      expect(await readFile(join(tempDir, 'p.log'), 'utf8')).toContain('3 files done');
      return { exitCode: 0, stdout: '3 files done\n', stderr: '' };
    });

    await createPreflight({ sandbox, secrets: {} })(
      jobWith({ checks: ['npm test'], dir: tempDir }),
      new AbortController().signal,
    );
  });
});
