import { renderHook } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import type { RunAction, RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';

import { useDashboardShortcuts, type DashboardControls } from './use-dashboard-shortcuts';

const ALL: readonly RunAction[] = ['stop', 'retry', 'continue', 'resolve'];

const setup = ({
  cursor = makeRun({ id: 'r1', allowedActions: ALL }),
  canWrite = true,
  project = null,
}: { cursor?: RunRecord | null; canWrite?: boolean; project?: string | null } = {}) => {
  const act = vi.fn().mockResolvedValue({ ok: true, message: 'ok' });
  const resolve = vi.fn().mockResolvedValue(undefined);
  const controls: DashboardControls = {
    ids: ['r1'],
    cursor,
    sheetOpen: false,
    helpOpen: false,
    searchRef: { current: null },
    notifications: {
      permission: 'default',
      notificationsOn: false,
      attentionOn: false,
      batchesOn: false,
      setKind: vi.fn(),
      soundOn: false,
      promptDismissed: false,
      audio: () => null,
      enable: vi.fn(),
      disable: vi.fn(),
      setSound: vi.fn(),
      dismissPrompt: vi.fn(),
    },
    preference: 'system',
    setPreference: vi.fn(),
    setCursor: vi.fn(),
    openRun: vi.fn(),
    setTab: vi.fn(),
    toggleFollow: vi.fn(),
    toggleRail: vi.fn(),
    projects: ['/code/a', '/code/b'],
    project,
    setProject: vi.fn(),
    setHelpOpen: vi.fn(),
    announce: vi.fn(),
    act: canWrite ? act : null,
    resolve: canWrite ? resolve : null,
  };
  renderHook(() => {
    useDashboardShortcuts(controls);
  });
  return {
    user: userEvent.setup(),
    act,
    resolve,
    toggleRail: controls.toggleRail,
    setProject: controls.setProject,
  };
};

describe('run action shortcuts', () => {
  describe('User Interactions', () => {
    it.each([
      ['s', 'stop'],
      ['r', 'retry'],
      ['C', 'continue'],
    ] as const)('%s runs %s on the selected run', async (key, action) => {
      const { user, act } = setup();

      await user.keyboard(key);

      expect(act).toHaveBeenCalledWith({ action, id: 'r1', body: {} });
    });

    it('x resolves the selected run, with no reason', async () => {
      const { user, resolve } = setup();

      await user.keyboard('x');

      expect(resolve).toHaveBeenCalledWith(['r1'], null);
    });
  });

  describe('Edge Cases', () => {
    it('does nothing the selected run does not allow', async () => {
      const { user, act, resolve } = setup({
        cursor: makeRun({ id: 'r1', allowedActions: ['discard'] }),
      });

      await user.keyboard('srCx');

      expect(act).not.toHaveBeenCalled();
      expect(resolve).not.toHaveBeenCalled();
    });

    it('does nothing without a selected run', async () => {
      const { user, act } = setup({ cursor: null });

      await user.keyboard('s');

      expect(act).not.toHaveBeenCalled();
    });

    it('does nothing when the page cannot write, as in LAN mode', async () => {
      const { user, act, resolve } = setup({ canWrite: false });

      await user.keyboard('srCx');

      expect(act).not.toHaveBeenCalled();
      expect(resolve).not.toHaveBeenCalled();
    });
  });
});

describe('rail shortcut', () => {
  it('b collapses or expands the projects rail', async () => {
    const { user, toggleRail } = setup();

    await user.keyboard('b');

    expect(toggleRail).toHaveBeenCalledTimes(1);
  });
});

describe('project shortcuts', () => {
  it('] selects the next project in the rail', async () => {
    const { user, setProject } = setup({ project: '/code/a' });

    await user.keyboard(']');

    expect(setProject).toHaveBeenCalledWith('/code/b');
  });

  it('[ selects the previous project, back to all projects', async () => {
    const { user, setProject } = setup({ project: '/code/a' });

    await user.keyboard('[[');

    expect(setProject).toHaveBeenCalledWith(null);
  });

  it('0 selects all projects', async () => {
    const { user, setProject } = setup({ project: '/code/b' });

    await user.keyboard('0');

    expect(setProject).toHaveBeenCalledWith(null);
  });
});
