import { DEFAULT_LABEL_NAMES } from '#/labels';
import { join } from 'node:path';
import type { Exec } from '#/exec';
import { isProjectPaused, pauseProject, resumeProject } from '#/projects';
import { writeRunRecord } from '#/run-state';
import type { RunRecord } from '#/shared';
import { it, runRecord } from '#/test-support';
import { healthGate } from './health-gate.ts';

const REPO = '/home/me/app';

const failed = ({ n, error }: { n: number; error: string }): RunRecord =>
  runRecord({
    id: `run-${n}`,
    repo: REPO,
    status: 'failed',
    error,
    finishedAt: `2026-12-05T10:0${n}:00.000Z`,
  });

const setup = async ({ tempDir, errors }: { tempDir: string; errors: readonly string[] }) => {
  const runsDir = join(tempDir, 'runs');
  const controlDir = join(tempDir, 'control');
  await Promise.all(
    errors.map((error, i) => writeRunRecord({ dir: runsDir, record: failed({ n: i + 1, error }) })),
  );
  const state = { issue: 'OPEN' };
  const gh = vi.fn<Exec>(async (args) => {
    if (args[0] === 'issue' && args[1] === 'create') {
      return 'https://github.com/me/app/issues/77\n';
    }
    if (args[0] === 'issue' && args[1] === 'view') {
      return JSON.stringify({ state: state.issue });
    }
    return '';
  });
  const notify = vi.fn();
  const gate = healthGate({
    repo: REPO,
    controlDir,
    runsDir,
    gh,
    labels: DEFAULT_LABEL_NAMES,
    notify,
    warn: () => {},
    now: () => new Date('2026-12-05T11:00:00Z'),
  });
  return { gate, gh, notify, controlDir, state };
};

const creations = (gh: ReturnType<typeof vi.fn<Exec>>) =>
  gh.mock.calls.filter(([args]) => args[0] === 'issue' && args[1] === 'create');

describe('healthGate', () => {
  it('pauses the project and opens one issue when 3 runs fail the same way', async ({
    tempDir,
  }) => {
    const { gate, gh, notify, controlDir } = await setup({
      tempDir,
      errors: ['sandbox died', 'sandbox died', 'sandbox died'],
    });

    expect(await gate()).toBe(true);
    expect(await gate()).toBe(true);

    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(true);
    expect(creations(gh)).toHaveLength(1);
    const args = creations(gh)[0]?.[0] ?? [];
    expect(args).toContain('factory-health');
    expect(args.join(' ')).toContain('error: sandbox died');
    expect(args.join(' ')).toContain('run-3');
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify.mock.calls[0]?.[0]).toContain('#77');
  });

  it('counts catch-ups that fail again after a restart toward the streak', async ({ tempDir }) => {
    const reason = "Couldn't catch up with main: conflicts in src/sort.ts";
    const { gate, gh, controlDir } = await setup({
      tempDir,
      errors: [reason, reason, reason],
    });

    expect(await gate()).toBe(true);

    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(true);
    expect(creations(gh)[0]?.[0].join(' ')).toContain("couldn't catch up with main");
  });

  it('leaves the project running when the causes differ', async ({ tempDir }) => {
    const { gate, gh, controlDir } = await setup({
      tempDir,
      errors: ['sandbox died', 'disk full', 'sandbox died'],
    });

    expect(await gate()).toBe(false);

    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
    expect(creations(gh)).toHaveLength(0);
  });

  it('resumes the watch when the issue closes, and counts only later runs', async ({ tempDir }) => {
    const { gate, gh, controlDir, state } = await setup({
      tempDir,
      errors: ['sandbox died', 'sandbox died', 'sandbox died'],
    });
    await gate();

    state.issue = 'CLOSED';

    expect(await gate()).toBe(false);
    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
    expect(await gate()).toBe(false);
    expect(creations(gh)).toHaveLength(1);
  });

  it('starts counting again when a person resumes the project', async ({ tempDir }) => {
    const { gate, gh, controlDir } = await setup({
      tempDir,
      errors: ['sandbox died', 'sandbox died', 'sandbox died'],
    });
    await gate();

    await resumeProject({ dir: controlDir, repo: REPO });

    expect(await gate()).toBe(false);
    expect(creations(gh)).toHaveLength(1);
  });

  it('stays paused by a person, with no issue, until they resume', async ({ tempDir }) => {
    const { gate, controlDir } = await setup({ tempDir, errors: [] });
    await pauseProject({ dir: controlDir, repo: REPO, now: new Date() });

    expect(await gate()).toBe(true);
  });
});
