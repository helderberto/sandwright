// @vitest-environment jsdom
import type { QuickActs } from '@/hooks/use-quick-acts';
import type { RunAction } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

import { PendingContext } from './pending-context';
import { RunQuickActions } from './run-quick-actions';

const ALL: readonly RunAction[] = ['continue', 'retry', 'discard', 'resolve'];

const failed = (error: string, allowedActions: readonly RunAction[] = ALL) =>
  makeRun({ id: 'a', name: 'task-a', status: 'failed', error, allowedActions });

const quick = (overrides: Partial<QuickActs> = {}): QuickActs => ({
  act: vi.fn().mockResolvedValue(undefined),
  hidden: new Set(),
  failures: new Map(),
  stalled: new Set(),
  ...overrides,
});

const openMenu = async (user: ReturnType<typeof render>['user']) => {
  await user.click(screen.getByRole('button', { name: 'More actions for task-a' }));
  return screen.getByRole('menu');
};

describe('RunQuickActions', () => {
  describe('Rendering', () => {
    it.each([
      ['Budget exceeded', 'Continue'],
      ['Agent idle for 1800 seconds', 'Retry'],
      ['Not published: it changes .github/workflows/ci.yml', 'Resolve'],
    ])('makes the recommended step for "%s" its button: %s', (error, label) => {
      render(<RunQuickActions run={failed(error)} quick={quick()} />);

      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    });

    it('lists only the other allowed actions in its menu', async () => {
      const run = failed('Budget exceeded', ['continue', 'discard']);
      const { user } = render(<RunQuickActions run={run} quick={quick()} />);

      const menu = await openMenu(user);

      expect(
        within(menu)
          .getAllByRole('menuitem')
          .map((item) => item.textContent),
      ).toEqual(['Discard']);
    });

    it('shows the refusal of its last action', () => {
      const failures = new Map([['a', 'a is gone.']]);
      render(<RunQuickActions run={failed('boom')} quick={quick({ failures })} />);

      expect(screen.getByText('a is gone.')).toBeInTheDocument();
    });
  });

  describe('Pending', () => {
    it('shows its button busy and disabled while the action is in flight', () => {
      render(
        <PendingContext value={new Set(['continue:a'])}>
          <RunQuickActions run={failed('Budget exceeded')} quick={quick()} />
        </PendingContext>,
      );

      const button = screen.getByRole('button', { name: 'Continuing…' });
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('says a run is still waiting to start once its hold has run out', () => {
      render(<RunQuickActions run={failed('boom')} quick={quick({ stalled: new Set(['a']) })} />);

      expect(screen.getByText('Still waiting for the run to start')).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('acts at once on its button', async () => {
      const acts = quick();
      const { user } = render(<RunQuickActions run={failed('Budget exceeded')} quick={acts} />);

      await user.click(screen.getByRole('button', { name: 'Continue' }));

      expect(acts.act).toHaveBeenCalledWith({ action: 'continue', id: 'a' });
    });

    it('acts at once on a menu item', async () => {
      const acts = quick();
      const { user } = render(<RunQuickActions run={failed('Budget exceeded')} quick={acts} />);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: 'Resolve' }));

      expect(acts.act).toHaveBeenCalledWith({ action: 'resolve', id: 'a' });
    });

    it('asks before it discards', async () => {
      const acts = quick();
      const { user } = render(<RunQuickActions run={failed('Budget exceeded')} quick={acts} />);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: 'Discard' }));

      const dialog = screen.getByRole('dialog', { name: 'Discard task-a?' });
      expect(acts.act).not.toHaveBeenCalled();

      await user.click(within(dialog).getByRole('button', { name: 'Discard' }));

      expect(acts.act).toHaveBeenCalledWith({ action: 'discard', id: 'a' });
    });

    it('does not open the drawer of the row it sits in', async () => {
      const onRow = vi.fn();
      const { user } = render(
        <div onClick={onRow}>
          <RunQuickActions run={failed('Budget exceeded')} quick={quick()} />
        </div>,
      );

      await user.click(screen.getByRole('button', { name: 'Continue' }));

      expect(onRow).not.toHaveBeenCalled();
    });
  });

  describe('A green draft', () => {
    const green = makeRun({
      id: 'a',
      name: 'task-a',
      status: 'incomplete',
      prUrl: 'https://github.com/me/app/pull/9',
      allowedActions: ['ready', 'close', 'continue', 'resolve'],
      triage: {
        attention: true,
        needsYou: { action: 'Review', reason: 'Green draft: review it' },
        earlier: [],
        supersededBy: null,
      },
    });

    it('marks it ready with its button', async () => {
      const acts = quick();
      const { user } = render(<RunQuickActions run={green} quick={acts} />);

      await user.click(screen.getByRole('button', { name: 'Ready' }));

      expect(acts.act).toHaveBeenCalledWith({ action: 'ready', id: 'a' });
    });

    it('closes it from the menu', async () => {
      const acts = quick();
      const { user } = render(<RunQuickActions run={green} quick={acts} />);

      await user.click(within(await openMenu(user)).getByRole('menuitem', { name: 'Close' }));

      expect(acts.act).toHaveBeenCalledWith({ action: 'close', id: 'a' });
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing when the run allows none of the actions', () => {
      render(<RunQuickActions run={failed('boom', ['stop'])} quick={quick()} />);

      expect(screen.queryByRole('button')).toBeNull();
    });
  });
});
