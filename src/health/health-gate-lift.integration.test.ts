import { isProjectPaused, pauseProject, resumeProject } from '#/projects';
import { it } from '#/test-support';
import { RECHECK_MS } from './constants.ts';
import { BASE_RED, ghCalls, REPO, SAME_CAUSE, setup } from './gate-fixture.ts';

describe('healthGate, a cause that clears', () => {
  describe('when the cause clears', () => {
    it('lifts a base branch pause once its CI is green: resumes, comments, closes', async ({
      tempDir,
    }) => {
      const { gate, gh, notify, controlDir, world, clock } = await setup({
        tempDir,
        errors: [BASE_RED, BASE_RED, BASE_RED],
      });
      await gate();
      world.baseGreen = true;
      clock.at += RECHECK_MS;

      expect(await gate()).toBe(false);

      expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
      expect(ghCalls(gh, 'close')).toHaveLength(1);
      expect(ghCalls(gh, 'close')[0]).toEqual(
        expect.arrayContaining(['77', '--comment', expect.stringContaining('base branch')]),
      );
      expect(notify).toHaveBeenLastCalledWith(expect.stringContaining('resumed'));
      expect(await gate()).toBe(false);
    });

    it('stays paused while the cause holds, and checks again only after the interval', async ({
      tempDir,
    }) => {
      const { gate, gh, controlDir, world, clock } = await setup({
        tempDir,
        errors: [BASE_RED, BASE_RED, BASE_RED],
      });
      await gate();
      clock.at += RECHECK_MS;
      expect(await gate()).toBe(true);

      world.baseGreen = true;
      clock.at += RECHECK_MS - 1;

      expect(await gate()).toBe(true);
      expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(true);
      expect(ghCalls(gh, 'close')).toHaveLength(0);
    });

    it('leaves a pause with nothing to recheck for a person', async ({ tempDir }) => {
      const { gate, gh, world, clock } = await setup({ tempDir, errors: SAME_CAUSE });
      await gate();
      world.baseGreen = true;
      world.doctor = 'ok';
      clock.at += RECHECK_MS * 10;

      expect(await gate()).toBe(true);
      expect(ghCalls(gh, 'close')).toHaveLength(0);
    });
  });

  describe('one open health issue', () => {
    it('comments on the open issue when a new pause comes, not a second issue', async ({
      tempDir,
    }) => {
      const { gate, gh, controlDir, state } = await setup({ tempDir, errors: SAME_CAUSE });
      state.open = [41];
      await gate();
      await resumeProject({ dir: controlDir, repo: REPO });
      await gate();

      expect(ghCalls(gh, 'create')).toHaveLength(0);
      expect(ghCalls(gh, 'comment')[0]).toEqual(expect.arrayContaining(['41', '--body']));
      expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
    });
  });

  describe('machineStalled', () => {
    it('pauses the project and names the failing doctor check and its fix', async ({ tempDir }) => {
      const { machineStalled, gh, notify, controlDir } = await setup({ tempDir, errors: [] });

      expect(await machineStalled()).toBe(true);

      expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(true);
      const body = ghCalls(gh, 'create')[0]?.join(' ') ?? '';
      expect(body).toContain('VM');
      expect(body).toContain('limactl start sandwright');
      expect(notify).toHaveBeenCalledWith(expect.stringContaining('#77'));
    });

    it('lifts itself once that check passes', async ({ tempDir }) => {
      const { gate, machineStalled, gh, controlDir, world, clock } = await setup({
        tempDir,
        errors: [],
      });
      await machineStalled();
      expect(await gate()).toBe(true);
      world.doctor = 'ok';
      clock.at += RECHECK_MS;

      expect(await gate()).toBe(false);

      expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
      expect(ghCalls(gh, 'close')[0]).toEqual(
        expect.arrayContaining(['77', '--comment', expect.stringContaining('`vm`')]),
      );
    });

    it('pauses nothing when every doctor check passes', async ({ tempDir }) => {
      const { machineStalled, gh, controlDir, world } = await setup({ tempDir, errors: [] });
      world.doctor = 'ok';

      expect(await machineStalled()).toBe(false);

      expect(await isProjectPaused({ dir: controlDir, repo: REPO })).toBe(false);
      expect(ghCalls(gh, 'create')).toHaveLength(0);
    });

    it('leaves a project that is already paused alone', async ({ tempDir }) => {
      const { machineStalled, gh, controlDir } = await setup({ tempDir, errors: [] });
      await pauseProject({ dir: controlDir, repo: REPO, now: new Date() });

      await machineStalled();

      expect(ghCalls(gh, 'create')).toHaveLength(0);
    });
  });
});
