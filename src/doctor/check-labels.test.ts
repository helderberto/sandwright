import { DEFAULT_LABEL_NAMES, type LabelNames } from '#/labels';
import { projectConfig } from '#/test-support';
import { checkLabels } from './check-labels.ts';
import type { DoctorDeps, DoctorExec } from './types.ts';

const listing = (names: readonly string[]): DoctorExec =>
  vi.fn<DoctorExec>(async () => ({
    ok: true,
    stdout: JSON.stringify(names.map((name) => ({ name }))),
    error: '',
    missing: false,
  }));

const config = (labels: LabelNames): DoctorDeps['loadProjectConfig'] =>
  vi.fn(async () => projectConfig({ labels }));

const ALL = [
  'agent-ready',
  'hitl',
  'sandwright-blocked',
  'priority:high',
  'priority:low',
  'refactor',
  'flaky',
  'factory-health',
  'plan',
  'plan-ok',
  'chore',
];

describe('checkLabels', () => {
  it("passes when the repo has every label, reading them in the repo's folder", async () => {
    const exec = listing(ALL);

    await expect(
      checkLabels({ exec, loadProjectConfig: config(DEFAULT_LABEL_NAMES), repo: '/code/app' }),
    ).resolves.toMatchObject({ id: 'labels', status: 'ok' });
    expect(exec).toHaveBeenCalledWith({
      bin: 'gh',
      args: ['label', 'list', '--limit', '500', '--json', 'name'],
      cwd: '/code/app',
    });
  });

  it('names the missing labels and prints sandwright labels as the fix', async () => {
    await expect(
      checkLabels({
        exec: listing(['hitl']),
        loadProjectConfig: config(DEFAULT_LABEL_NAMES),
        repo: '/code/app',
      }),
    ).resolves.toMatchObject({
      status: 'warn',
      detail: expect.stringContaining('agent-ready'),
      fix: 'sandwright labels',
    });
  });

  it('reads the names the repo maps', async () => {
    const names = { ...DEFAULT_LABEL_NAMES, ready: 'ai' };

    await expect(
      checkLabels({
        exec: listing(ALL.map((n) => (n === 'agent-ready' ? 'ai' : n))),
        loadProjectConfig: config(names),
        repo: '/r',
      }),
    ).resolves.toMatchObject({ status: 'ok' });
  });

  it('skips a repo gh cannot read labels from', async () => {
    const exec = vi.fn<DoctorExec>(async () => ({
      ok: false,
      stdout: '',
      error: 'no git remotes',
      missing: false,
    }));

    await expect(
      checkLabels({ exec, loadProjectConfig: config(DEFAULT_LABEL_NAMES), repo: '/code/app' }),
    ).resolves.toMatchObject({
      status: 'ok',
      detail: "skipped: gh can't read this repo's labels",
    });
  });
});
