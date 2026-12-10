import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { AGENT, SANDBOX, type Job, type RunContext } from '#/shared';
import { gitEnv, it } from '#/test-support';
import { createJobRunner } from '#/runners';
import { sandwrightSandbox } from './sandwright-sandbox.ts';

const trackPass: RunContext['trackPass'] = async (_, work) => work();
const trackPassEnd: RunContext['trackPassEnd'] = async () => {};
const trackReview: RunContext['trackReview'] = async (work) => work();

// Stands in for the claude binary: a coder turn commits a file and says it is done, a review approves.
const FAKE_CLAUDE = `#!/bin/sh
cat > /dev/null
case "$*" in
  *stream-json*)
    echo "$CLAUDE_CODE_TMPDIR" > added.txt
    git add added.txt
    git commit -q -m "add a file"
    echo '{"type":"assistant","message":{"content":[{"type":"text","text":"done <promise>COMPLETE</promise>"}],"usage":{"input_tokens":3}}}'
    echo '{"type":"result","session_id":"sess-1","total_cost_usd":0.5,"usage":{"input_tokens":3,"output_tokens":4}}'
    ;;
  *)
    echo '<review>{"verdict":"approve","findings":[]}</review>'
    ;;
esac
`;

const context = (): RunContext => ({
  signal: new AbortController().signal,
  trackPass,
  trackPassEnd,
  trackCheck: async () => {},
  trackWait: async () => {},
  trackReview,
  trackActivity: () => {},
});

const bedIn = async ({ tempDir, setup }: { tempDir: string; setup: readonly string[] }) => {
  const repo = join(tempDir, 'repo');
  const bin = join(tempDir, 'bin');
  const claudeHome = join(tempDir, 'claude-home');
  await Promise.all(
    [repo, bin, claudeHome, `${claudeHome}-login-sandwright-r-s1`].map((dir) =>
      mkdir(dir, { recursive: true }),
    ),
  );
  await writeFile(join(bin, 'claude'), FAKE_CLAUDE);
  await chmod(join(bin, 'claude'), 0o755);
  vi.stubEnv('PATH', `${bin}:${process.env.PATH}`);
  vi.stubEnv('HOME', join(tempDir, 'home'));
  await writeFile(join(repo, 'brief.md'), 'Add a file. Print <promise>COMPLETE</promise>.');
  await writeFile(join(repo, 'AGENTS.md'), 'Be brief.');
  const git = (args: readonly string[]) =>
    promisify(execFile)('git', [...args], { cwd: repo, env: gitEnv() });
  await git(['init', '-q', '-b', 'main']);
  await git(['config', 'user.email', 'a@b.c']);
  await git(['config', 'user.name', 'n']);
  await git(['add', '.']);
  await git(['commit', '-q', '-m', 'init']);
  const job = {
    name: 'r',
    repo,
    brief: join(repo, 'brief.md'),
    branch: 'sandwright/r-s1',
    agent: AGENT.claudeCode,
    model: 'claude-opus-5-5',
    maxIterations: 2,
    logPath: join(tempDir, 'r.log'),
    skillsDir: null,
    claudeHome,
    toolchainMounts: [],
    setup,
    checks: ['test -f added.txt && test -f setup-ran'],
    copyToWorktree: [],
    env: {},
    sandbox: SANDBOX.sandwright,
    promptArgs: {},
    issue: null,
    pull: null,
    review: true,
    reviewModel: 'claude-opus-5-5',
    failFirst: null,
  } as unknown as Job;
  return { job, git };
};

const privateFolders = async () =>
  (await readdir(tmpdir())).filter((name) => name.startsWith('sandwright-box-'));

// Bubblewrap runs on Linux and Seatbelt on macOS; CI runs this on both.
describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'a run in the sandwright sandbox',
  () => {
    it('commits, passes its checks and gets a review', async ({ tempDir }) => {
      const { job, git } = await bedIn({ tempDir, setup: ['echo ready > setup-ran'] });
      const noGates = {
        checkSlots: { dir: join(tempDir, 'slots'), max: 1, intervalMs: 5 },
        load: { maxLoad: 1_000, read: () => 0, intervalMs: 5 },
      };

      const outcome = await createJobRunner({ secrets: {}, gates: noGates })(job, context());

      expect(outcome).toMatchObject({
        commits: 1,
        completed: true,
        reviews: [{ verdict: 'approve' }],
      });
      expect((await git(['log', '--format=%s', job.branch])).stdout).toBe('add a file\ninit\n');
      expect(await readFile(job.logPath, 'utf8')).toContain('exit 0: test -f added.txt');
      expect((await git(['show', `${job.branch}:added.txt`])).stdout).toMatch(
        /sandwright-box-.*\/tmp/,
      );
    });

    it('runs setup through the proxy without the run secrets, locks the agent phase, and logs a refused host', async ({
      tempDir,
    }) => {
      const origin = createServer((socket) => socket.destroy());
      await new Promise<void>((resolve) => origin.listen(0, '127.0.0.1', resolve));
      const { port } = origin.address() as AddressInfo;
      const dial = `bash -c 'exec 3<>/dev/tcp/127.0.0.1/${port}'`;
      const setup = [
        'echo "token=[$SECRET_TOKEN]" > setup-env',
        `${dial} || echo refused > setup-dial`,
      ];
      const { job } = await bedIn({ tempDir, setup });
      try {
        const session = await sandwrightSandbox.create({
          job,
          secrets: { SECRET_TOKEN: 'hunter2' },
        });
        try {
          const setupEnv = await session.exec('cat setup-env setup-dial');
          const agentEnv = await session.exec('echo "token=[$SECRET_TOKEN]"');
          const dialed = await session.exec(`${dial}; echo rc=$?`);
          const refused = await session.exec(
            'curl -sS -m 5 -o /dev/null https://evil.example/ 2>&1',
          );

          expect(setupEnv.stdout).toContain('token=[]');
          expect(setupEnv.stdout).toContain('refused');
          expect(agentEnv.stdout).toContain('token=[hunter2]');
          expect(dialed.stdout).not.toContain('rc=0');
          expect(refused.stdout).toContain('403');
          expect(session.network?.().blocked).toEqual(['evil.example']);
        } finally {
          await session.close();
        }
        await vi.waitFor(async () =>
          expect(await readFile(job.logPath, 'utf8')).toContain(
            'sandwright: blocked host evil.example. To allow it, add "evil.example" to network.allow.',
          ),
        );
      } finally {
        origin.close();
      }
    });

    it('leaves no worktree, branch or private folder when setup fails', async ({ tempDir }) => {
      const { job, git } = await bedIn({ tempDir, setup: ['echo nope >&2', 'exit 3'] });
      // Its own tmp, so a box another test file opens meanwhile can't show up here.
      await mkdir(join(tempDir, 'scratch'));
      vi.stubEnv('TMPDIR', join(tempDir, 'scratch'));
      const before = await privateFolders();

      await expect(sandwrightSandbox.create({ job, secrets: {} })).rejects.toThrow(
        /Setup failed \(exit 3\).*nope/s,
      );

      expect(existsSync(join(job.repo, '.sandwright', 'worktrees', 'sandwright~r-s1'))).toBe(false);
      expect((await git(['branch', '--list', job.branch])).stdout).toBe('');
      expect(await privateFolders()).toEqual(before);
    });
  },
);
