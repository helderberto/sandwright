import { execFile, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { toolchainAccess } from '#/host-setup';
import { detectStack, readRepoFacts } from '#/init';
import { BUILT_IN_STACKS } from '#/stacks';
import { gitEnv, it } from '#/test-support';
import { bedIn } from './sandbox-bed.ts';
import { sandwrightSandbox } from './sandwright-sandbox.ts';

const FIXTURES = join(import.meta.dirname, '..', '..', 'test-support', 'stack-fixtures');
const HOST_HOME = homedir();
const NO_NETWORK = 'its setup or checks download from the network, which a fixture test never uses';

// Fixtures whose built-in setup or checks fetch something, so a test can't run them offline.
const NEEDS_NETWORK: Readonly<Record<string, string>> = {
  'python-pip': `pytest: ${NO_NETWORK}`,
  'python-uv': `pytest: ${NO_NETWORK}`,
  'python-poetry': `pytest: ${NO_NETWORK}`,
  ruby: `rake: ${NO_NETWORK}`,
  maven: `the surefire plugin: ${NO_NETWORK}`,
  elixir: `hex and rebar: ${NO_NETWORK}`,
};

// Fixtures that start a TCP server of their own. Seatbelt has no private loopback, so it refuses
// the listener, and Gradle's worker JVMs can't connect back. The Linux server or a VM mode runs them (#276).
const NEEDS_LOOPBACK_SERVER: Readonly<Record<string, string>> = {
  gradle: 'Gradle workers listen on loopback, which Seatbelt refuses (#276)',
};

const works = (bin: string, args: readonly string[]) =>
  spawnSync(bin, [...args], { stdio: 'ignore' }).status === 0;

// What each fixture needs on the host, probed the way a real run would meet it.
const NEEDS_ON_HOST: Readonly<Record<string, readonly (readonly string[])[]>> = {
  rust: [['cargo', '--version']],
  go: [['go', 'version']],
  php: [
    ['php', '--version'],
    ['composer', '--version'],
  ],
  deno: [['deno', '--version']],
  gradle: [
    ['java', '-version'],
    ['gradle', '--version'],
  ],
  dotnet: [['dotnet', '--version']],
};

const missingOnHost = (name: string) => {
  const absent = (NEEDS_ON_HOST[name] ?? []).find(([bin = '', ...args]) => !works(bin, args));
  return absent === undefined ? null : `${absent[0]} is not installed on this machine`;
};

const git = (args: readonly string[], cwd: string) =>
  promisify(execFile)('git', [...args], { cwd, env: gitEnv() });

describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'a repo of each stack goes through setup and checks in the sandbox',
  () => {
    it.for(Object.keys({ ...NEEDS_ON_HOST, ...NEEDS_NETWORK }))(
      '%s',
      async (name, { tempDir, skip }) => {
        const reason =
          NEEDS_NETWORK[name] ??
          (process.platform === 'darwin' ? NEEDS_LOOPBACK_SERVER[name] : undefined) ??
          missingOnHost(name);
        if (reason !== null) {
          skip(reason);
        }
        const { job } = await bedIn(tempDir);
        await cp(join(FIXTURES, name), job.repo, { recursive: true });
        await git(['add', '.'], job.repo);
        await git(['commit', '-q', '-m', 'fixture'], job.repo);
        const proposal = detectStack(await readRepoFacts(job.repo));
        const toolchain = toolchainAccess({
          stacks: BUILT_IN_STACKS,
          files: (await readRepoFacts(job.repo)).files,
          home: HOST_HOME,
          env: process.env,
          exists: existsSync,
        });
        expect(proposal.checks).not.toEqual([]);

        const session = await sandwrightSandbox.create({
          job: {
            ...job,
            setup: proposal.setup,
            checks: proposal.checks,
            stacks: BUILT_IN_STACKS,
            toolchainMounts: toolchain.mounts,
            env: toolchain.env,
          },
          secrets: {},
        });
        try {
          const results = await Promise.all(
            proposal.checks.map(async (check) => ({ check, ...(await session.exec(check)) })),
          );

          expect(
            results.map(
              ({ check, exitCode, stderr }) =>
                `${check}: ${exitCode}${exitCode === 0 ? '' : ` ${stderr.slice(-600)}`}`,
            ),
          ).toEqual(proposal.checks.map((check) => `${check}: 0`));
        } finally {
          await session.close();
        }
      },
    );
  },
);
