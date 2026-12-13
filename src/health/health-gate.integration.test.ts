import { isProjectPaused, pauseProject, resumeProject } from '#/projects';
import { it } from '#/test-support';
import { ghCalls, REPO, setup } from './gate-fixture.ts';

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
    expect(ghCalls(gh, 'create')).toHaveLength(1);
    const args = ghCalls(gh, 'create')[0] ?? [];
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
    expect(ghCalls(gh, 'create')[0]?.join(' ')).toContain("couldn't catch up with main");
  });

  it('leaves the project running when the causes differ', async ({ tempDir }) => {
    const { gate, gh, controlDir } = await setup({
      tempDir,
      errors: ['sandbox died', 'disk full', 'sandbox died'],
    });

    expect(await gate()).toBe(false);

    expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
    expect(ghCalls(gh, 'create')).toHaveLength(0);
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
    expect(ghCalls(gh, 'create')).toHaveLength(1);
  });

  it('starts counting again when a person resumes the project', async ({ tempDir }) => {
    const { gate, gh, controlDir } = await setup({
      tempDir,
      errors: ['sandbox died', 'sandbox died', 'sandbox died'],
    });
    await gate();

    await resumeProject({ dir: controlDir, repo: REPO });

    expect(await gate()).toBe(false);
    expect(ghCalls(gh, 'create')).toHaveLength(1);
  });

  it('stays paused by a person, with no issue, until they resume', async ({ tempDir }) => {
    const { gate, controlDir } = await setup({ tempDir, errors: [] });
    await pauseProject({ dir: controlDir, repo: REPO, now: new Date() });

    expect(await gate()).toBe(true);
  });
});
