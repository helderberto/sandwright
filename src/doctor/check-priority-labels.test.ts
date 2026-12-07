import { checkPriorityLabels } from './check-priority-labels.ts';
import type { DoctorExec } from './types.ts';

const labels = (names: readonly string[]): DoctorExec =>
  vi.fn<DoctorExec>(async () => ({
    ok: true,
    stdout: JSON.stringify(names.map((name) => ({ name }))),
    error: '',
    missing: false,
  }));

describe('checkPriorityLabels', () => {
  it("passes when the repo has both labels, reading them in the repo's folder", async () => {
    const exec = labels(['agent-ready', 'priority:high', 'priority:low']);

    await expect(checkPriorityLabels({ exec, repo: '/code/app' })).resolves.toMatchObject({
      id: 'priority-labels',
      status: 'ok',
    });
    expect(exec).toHaveBeenCalledWith({
      bin: 'gh',
      args: ['label', 'list', '--limit', '500', '--json', 'name'],
      cwd: '/code/app',
    });
  });

  it('offers the gh command that creates the missing labels', async () => {
    await expect(
      checkPriorityLabels({ exec: labels(['priority:high']), repo: '/code/app' }),
    ).resolves.toMatchObject({
      status: 'warn',
      detail: 'missing priority:low: every ready issue runs in number order',
      fix: 'gh label create priority:low --color c5def5 --description "sandwright runs it after other ready issues"',
    });
  });

  it('skips a repo gh cannot read labels from', async () => {
    const exec = vi.fn<DoctorExec>(async () => ({
      ok: false,
      stdout: '',
      error: 'no git remotes',
      missing: false,
    }));

    await expect(checkPriorityLabels({ exec, repo: '/code/app' })).resolves.toMatchObject({
      status: 'ok',
      detail: "skipped: gh can't read this repo's labels",
    });
  });
});
