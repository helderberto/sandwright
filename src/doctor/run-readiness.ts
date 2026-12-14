import { join } from 'node:path';
import { PROJECT_ENV_FILE } from '#/config';
import type { ProjectState } from '#/projects';
import { agentsOf } from './agents-of.ts';
import { loadMachine } from './check-machine-config.ts';
import { checkLogin } from './check-login.ts';
import { sandboxSpecs } from './check-vm.ts';
import { CHECK_STATUS } from './constants.ts';
import { checkDisk, checkStale, checkWatches } from './ready-checks.ts';
import type { DoctorDeps, DoctorFacts, Readiness, ReadyCheck } from './types.ts';
import { withTimeout } from './with-timeout.ts';

export interface ReadinessLive {
  readonly repos: readonly string[];
  readonly states: readonly ProjectState[];
  readonly freeBytes: readonly number[];
  readonly staleCount: number;
}

interface ReadySpec {
  readonly name: string;
  readonly run: () => Promise<boolean>;
  readonly passed: string;
  readonly failed: string;
}

const checkGh = async ({ exec }: Pick<DoctorDeps, 'exec'>) =>
  (await exec({ bin: 'gh', args: ['auth', 'status'] })).ok;

const loginSpecs = async ({
  deps,
  facts,
  repos,
}: {
  deps: DoctorDeps;
  facts: DoctorFacts;
  repos: readonly string[];
}): Promise<readonly ReadySpec[]> => {
  const machine = await loadMachine({ path: facts.paths.configFile, ...deps });
  const targets = (
    await Promise.all(
      (repos.length === 0 ? [null] : repos).map(async (repo) =>
        (await agentsOf({ deps, repo, machine })).map((one) => ({ repo, ...one })),
      ),
    )
  ).flat();
  const bins = [...new Set(targets.map(({ agent }) => agent.cli.bin))];
  return bins.map((bin) => ({
    name: `login:${bin}`,
    passed: 'logged in',
    failed: 'not logged in',
    run: async () => {
      const results = await Promise.all(
        targets
          .filter(({ agent }) => agent.cli.bin === bin)
          .map(({ repo, agent, model }) =>
            checkLogin({
              ...deps,
              agent,
              model,
              projectEnvFile: repo === null ? null : join(repo, PROJECT_ENV_FILE),
              machineEnvFile: facts.paths.envFile,
              hostEnv: facts.hostEnv,
              home: facts.paths.home,
              now: facts.now,
            }),
          ),
      );
      return results.every(({ status }) => status !== CHECK_STATUS.fail);
    },
  }));
};

const sandboxReadySpecs = async ({ deps, facts }: { deps: DoctorDeps; facts: DoctorFacts }) => {
  const machine = await loadMachine({ path: facts.paths.configFile, ...deps });
  return sandboxSpecs({ platform: facts.platform, vm: machine.config?.vm, exec: deps.exec }).map(
    ({ id, run }): ReadySpec => ({
      name: id,
      passed: 'up',
      failed: 'not ready',
      run: async () => (await run()).status !== CHECK_STATUS.fail,
    }),
  );
};

// Each reason is fixed text: a probe's own error may name a path.
const runSpec = ({ spec, timeoutMs }: { spec: ReadySpec; timeoutMs: number }) =>
  withTimeout<ReadyCheck>({
    task: async () => {
      const ok = await spec.run();
      return { name: spec.name, ok, reason: ok ? spec.passed : spec.failed };
    },
    timeoutMs,
    fallback: () => ({ name: spec.name, ok: false, reason: 'no answer' }),
  });

export const runReadiness = async ({
  deps,
  facts,
  live,
}: {
  deps: DoctorDeps;
  facts: DoctorFacts;
  live: ReadinessLive;
}): Promise<Readiness> => {
  const specs = [
    ...(await sandboxReadySpecs({ deps, facts })),
    { name: 'gh', passed: 'signed in', failed: 'not signed in', run: () => checkGh(deps) },
    ...(await loginSpecs({ deps, facts, repos: live.repos })),
  ];
  const probed = await Promise.all(
    specs.map((spec) => runSpec({ spec, timeoutMs: facts.timeoutMs })),
  );
  const checks = [
    checkWatches(live.states),
    ...probed,
    checkDisk(live.freeBytes),
    checkStale(live.staleCount),
  ];
  return { ok: checks.every(({ ok }) => ok), checks };
};
