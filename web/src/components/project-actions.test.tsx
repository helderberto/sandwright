// @vitest-environment jsdom
import { useState } from 'react';

import type { RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

import { AnnounceContext } from './announce-context';
import { ProjectActions, type RailActions } from './project-actions';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');
const REPO = '/code/corpore';
const ISSUES = 'https://github.com/acme/corpore/issues?q=label%3Aagent-ready';

const running = makeRun({
  id: 'live-1',
  repo: REPO,
  batchId: 'batch-9',
  status: 'running',
  allowedActions: ['stop', 'stopBatch'],
});

const stale = makeRun({
  id: 'stale-1',
  repo: REPO,
  name: 'old-fix.md',
  status: 'failed',
  finishedAt: '2026-12-05T09:00:00.000Z',
});

interface HarnessProps {
  readonly actions: RailActions;
}

const Harness = ({ actions }: HarnessProps) => {
  const [open, setOpen] = useState(false);
  return (
    <ProjectActions
      project={{ repo: REPO, label: 'corpore' }}
      actions={actions}
      open={open}
      onOpenChange={setOpen}
    />
  );
};

const renderActions = (runs: readonly RunRecord[], overrides: Partial<RailActions> = {}) => {
  const onAct = vi.fn().mockResolvedValue({ ok: true, message: 'Asked' });
  const onResolve = vi.fn().mockResolvedValue(undefined);
  const actions: RailActions = {
    runs,
    now: NOW,
    readyIssues: { [REPO]: ISSUES },
    onAct,
    onResolve,
    ...overrides,
  };
  const announce = vi.fn();
  return {
    onAct,
    onResolve,
    announce,
    ...render(
      <AnnounceContext value={announce}>
        <Harness actions={actions} />
      </AnnounceContext>,
    ),
  };
};

const openMenu = async (user: ReturnType<typeof render>['user']) => {
  await user.click(screen.getByRole('button', { name: 'Actions for corpore' }));
  return screen.getByRole('menu');
};

describe('ProjectActions', () => {
  describe('Rendering', () => {
    it('offers every action that applies', async () => {
      const { user } = renderActions([running, stale]);

      const menu = await openMenu(user);

      expect(
        within(menu)
          .getAllByRole('menuitem')
          .map((item) => item.textContent),
      ).toEqual([
        'Copy run command',
        'Copy watch command',
        'Open ready issues',
        'Stop batch',
        'Resolve 1 stale run',
      ]);
      expect(within(menu).getByRole('menuitem', { name: 'Open ready issues' })).toHaveAttribute(
        'href',
        ISSUES,
      );
    });

    it('offers only the copies without a GitHub remote, a live batch or stale runs', async () => {
      const { user } = renderActions([makeRun({ repo: REPO })], { readyIssues: {} });

      const menu = await openMenu(user);

      expect(
        within(menu)
          .getAllByRole('menuitem')
          .map((item) => item.textContent),
      ).toEqual(['Copy run command', 'Copy watch command']);
    });

    it('hides the writes when the page cannot write', async () => {
      const { user } = renderActions([running, stale], { onAct: null, onResolve: null });

      const menu = await openMenu(user);

      expect(within(menu).queryByRole('menuitem', { name: 'Stop batch' })).toBeNull();
      expect(within(menu).queryByRole('menuitem', { name: /stale/ })).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('copies the run command', async () => {
      const { user, announce } = renderActions([]);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: /run command/ }));

      expect(await navigator.clipboard.readText()).toBe(
        'cd /code/corpore && sandwright run --issues',
      );
      expect(announce).toHaveBeenCalledWith('Copied');
    });

    it('copies the watch command', async () => {
      const { user } = renderActions([]);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: /watch/ }));

      expect(await navigator.clipboard.readText()).toBe(
        'cd /code/corpore && sandwright run --issues --watch',
      );
    });

    it('stops the batch once confirmed', async () => {
      const { user, onAct } = renderActions([running]);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: 'Stop batch' }));
      const dialog = screen.getByRole('dialog', { name: 'Stop batch batch-9?' });
      expect(onAct).not.toHaveBeenCalled();
      await user.click(within(dialog).getByRole('button', { name: 'Stop batch' }));

      expect(onAct).toHaveBeenCalledWith({ action: 'stopBatch', id: 'batch-9', body: {} });
    });

    it('lists the stale runs before resolving them', async () => {
      const { user, onResolve } = renderActions([stale]);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: /stale/ }));
      const dialog = screen.getByRole('dialog', { name: 'Resolve 1 stale run?' });
      expect(within(dialog).getByRole('listitem')).toHaveTextContent('old-fix.md');
      await user.click(within(dialog).getByRole('button', { name: 'Resolve' }));

      expect(onResolve).toHaveBeenCalledWith(['stale-1'], null);
    });

    it('does nothing when the confirm is cancelled', async () => {
      const { user, onResolve } = renderActions([stale]);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: /stale/ }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onResolve).not.toHaveBeenCalled();
    });
  });
});
