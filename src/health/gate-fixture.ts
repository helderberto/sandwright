import { join } from 'node:path';
import type { CheckResult } from '#/doctor';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { writeRunRecord } from '#/run-state';
import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { healthGate } from './health-gate.ts';

export const REPO = '/home/me/app';

const failed = ({ n, error }: { n: number; error: string }): RunRecord =>
  runRecord({
    id: `run-${n}`,
    repo: REPO,
    status: 'failed',
    error,
    finishedAt: `2026-12-05T10:0${n}:00.000Z`,
  });

export const SAME_CAUSE = ['sandbox died', 'sandbox died', 'sandbox died'];
export const BASE_RED =
  "`pnpm test` fails on the base branch main, so the run didn't start. Fix it on the base branch.";

const doctorCheck = (status: CheckResult['status']): CheckResult => ({
  id: 'vm',
  label: 'VM',
  status,
  detail: 'is stopped',
  fix: 'limactl start sandwright',
});

export const setup = async ({
  tempDir,
  errors,
}: {
  tempDir: string;
  errors: readonly string[];
}) => {
  const runsDir = join(tempDir, 'runs');
  const controlDir = join(tempDir, 'control');
  await Promise.all(
    errors.map((error, i) => writeRunRecord({ dir: runsDir, record: failed({ n: i + 1, error }) })),
  );
  const state = { issue: 'OPEN', open: [] as readonly number[] };
  const world = { baseGreen: false, doctor: 'fail' as CheckResult['status'] };
  const clock = { at: Date.parse('2026-12-05T11:00:00Z') };
  const gh = vi.fn<Exec>(async (args) => {
    if (args[0] === 'issue' && args[1] === 'create') {
      return 'https://github.com/me/app/issues/77\n';
    }
    if (args[0] === 'issue' && args[1] === 'list') {
      return JSON.stringify(state.open.map((number) => ({ number })));
    }
    if (args[0] === 'issue' && args[1] === 'view') {
      return JSON.stringify({ state: state.issue });
    }
    return '';
  });
  const notify = vi.fn();
  const { paused, machineStalled } = healthGate({
    repo: REPO,
    controlDir,
    runsDir,
    gh,
    labels: DEFAULT_LABEL_NAMES,
    notify,
    warn: () => {},
    now: () => new Date(clock.at),
    baseCleared: async () => world.baseGreen,
    doctor: async () => [doctorCheck(world.doctor)],
  });
  return { gate: paused, machineStalled, gh, notify, controlDir, state, world, clock };
};

export const ghCalls = (gh: ReturnType<typeof vi.fn<Exec>>, verb: string) =>
  gh.mock.calls.map(([args]) => args).filter((args) => args[0] === 'issue' && args[1] === verb);
