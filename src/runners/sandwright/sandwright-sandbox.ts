import { existsSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import { agentNamed } from '#/agents';
import { createHostGit } from '#/exec';
import { openBox, type Box, type RunSpec } from '#/sandbox';
import { redact, type Job } from '#/shared';
import { BUILT_IN_STACKS, markerFiles } from '#/stacks';
import type { AskRequest, Sandbox, SandboxSession, SandboxSpec } from '#/runners';
import { linkInto } from './agent-install.ts';
import { runAgentPass } from './agent-pass.ts';
import { SETUP_TIMEOUT_MS } from './constants.ts';
import { keepSessions } from './keep-sessions.ts';
import { hostTools } from './host-tools.ts';
import {
  droppedPortsLine,
  droppedVmLine,
  hostLogLine,
  networkOf,
  setupNetworkOf,
} from './network-of.ts';
import { baseSpec } from './run-spec.ts';
import { stageHome } from './stage-home.ts';
import { closeWorktree, discardWorktree, openWorktree, type Worktree } from './worktree.ts';

// Seatbelt answers a read of an unlisted path with a refusal, which tools that search upward, such
// as cargo for a workspace, treat as an error. Bubblewrap shows the path as missing, which they
// accept, and a mounted manifest would show its missing sources instead.
const repoFilesOf = (job: Job) =>
  process.platform === 'darwin'
    ? markerFiles({ stacks: job.stacks ?? BUILT_IN_STACKS, repo: job.repo, exists: existsSync })
    : [];

const SHELL = ['sh', '-c'] as const;

const ERROR_TAIL_CHARS = 4_000;

// The name and email a host's git would sign commits with, so the sandbox's git can too.
const identityOf = async (repo: string) => {
  const git = createHostGit(repo);
  const read = (key: string) =>
    git(['config', key]).then(
      (value) => value.trim(),
      () => '',
    );
  const [name, email] = await Promise.all([read('user.name'), read('user.email')]);
  return {
    ...(name === '' ? {} : { GIT_AUTHOR_NAME: name, GIT_COMMITTER_NAME: name }),
    ...(email === '' ? {} : { GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_EMAIL: email }),
  };
};

const runSetup = async ({
  job,
  box,
  spec,
}: {
  job: Job;
  box: Box;
  spec: Omit<RunSpec, 'argv' | 'stdin' | 'network'>;
}) => {
  if (job.setup.length === 0) {
    return;
  }
  const command = job.setup.join(' && ');
  await appendFile(job.logPath, `\nsandwright: setup: ${redact(command)}\n`);
  const result = await box.run(
    { ...spec, network: setupNetworkOf(job), argv: [...SHELL, command] },
    { timeoutMs: SETUP_TIMEOUT_MS },
  );
  await appendFile(
    job.logPath,
    redact(`${result.stdout}${result.stderr}\nsandwright: exit ${result.exitCode}: setup\n`),
  );
  if (result.exitCode !== 0) {
    const printed = `${result.stdout}\n${result.stderr}`.slice(-ERROR_TAIL_CHARS).trim();
    throw new Error(redact(`Setup failed (exit ${result.exitCode}): ${printed}`));
  }
};

const sessionOf = ({
  job,
  box,
  worktree,
  spec,
}: {
  job: Job;
  box: Box;
  worktree: Worktree;
  spec: Omit<RunSpec, 'argv' | 'stdin'>;
}): SandboxSession => {
  const git = createHostGit(worktree.path);
  const closeOnce = async () => {
    box.close();
    await closeWorktree({ job, path: worktree.path });
  };
  const closing = new Map<'once', Promise<void>>();
  return {
    network: () => {
      const { blocked } = box.network();
      return { blocked };
    },
    exec: (command, options) =>
      box.run(
        { ...spec, argv: [...SHELL, command], stdin: options?.stdin },
        { onLine: options?.onLine },
      ),
    run: async (request) => {
      const head = (await git(['rev-parse', 'HEAD'])).trim();
      const result = await runAgentPass({
        job,
        request,
        runCommand: ({ command, stdin, options }) =>
          box.run({ ...spec, argv: [...SHELL, command], stdin }, options),
        commits: async () => Number((await git(['rev-list', '--count', `${head}..HEAD`])).trim()),
      });
      await keepSessions({
        result,
        agent: request.agent,
        worktree: worktree.path,
        from: box.home,
        log: (text) => appendFile(job.logPath, text),
      });
      return result;
    },
    // Closing twice is fine: a run's cleanup may close a session its abort already closed.
    close: () => {
      const once = closing.get('once') ?? closeOnce();
      closing.set('once', once);
      return once;
    },
  };
};

// The sandbox seam on sandwright's own sandbox module. Bubblewrap, on Linux.
export const sandwrightSandbox: Sandbox = {
  create: async ({ job, secrets }: SandboxSpec) => {
    const agent = agentNamed(job.agent);
    const worktree = await openWorktree(job);
    try {
      const logged = new Set<string>();
      const network = networkOf({ job, agent });
      const dropped = droppedPortsLine(job);
      if (dropped !== null) {
        await appendFile(job.logPath, `\n${dropped}`).catch(() => {});
      }
      const vmLine = droppedVmLine({ job, platform: process.platform });
      if (vmLine !== null) {
        await appendFile(job.logPath, `\n${vmLine}`).catch(() => {});
      }
      const box = await openBox({
        vm: job.vm === true,
        onHost: (event) => {
          const line = hostLogLine({ event });
          if (line !== null && !logged.has(line)) {
            logged.add(line);
            void appendFile(job.logPath, `\n${line}`).catch(() => {});
          }
        },
      });
      try {
        await stageHome({ job, home: box.home });
        const tools = hostTools({
          path: process.env.PATH ?? '',
          agentBin:
            agent
              .headless({ prompt: '', model: job.model, settings: { extraArgs: [], config: {} } })
              .command.split(' ')[0] ?? '',
        });
        linkInto({ bin: box.bin, links: tools.links });
        const identity = await identityOf(job.repo);
        const specOf = (visible: Readonly<Record<string, string>>) =>
          baseSpec({
            job,
            secrets: visible,
            worktree: worktree.path,
            git: worktree.git,
            tools,
            identity,
            home: box.home,
            repoFiles: repoFilesOf(job),
          });
        const base = specOf(secrets);
        const spec = { ...base, env: { ...agent.sandboxEnv(box.tmp), ...base.env } };
        // Setup runs through the proxy, any public host, and without the run's secrets.
        await runSetup({ job, box, spec: specOf({}) });
        return sessionOf({ job, box, worktree, spec: { ...spec, network } });
      } catch (error) {
        box.close();
        throw error;
      }
    } catch (error) {
      await discardWorktree({ job, worktree });
      throw error;
    }
  },
  ask: async ({ job, secrets, agent, settings, prompt, signal }: AskRequest) => {
    const session = await sandwrightSandbox.create({ job, secrets });
    try {
      const run = await session.run({
        agent,
        settings,
        prompt,
        maxIterations: 1,
        signal,
        trackActivity: () => {},
      });
      return run.stdout;
    } finally {
      await session.close();
    }
  },
};
