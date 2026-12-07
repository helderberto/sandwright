// @vitest-environment jsdom
import { projectsFrom } from '@/lib/projects';
import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/testing-library';

import { ProjectCard } from './project-card';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');
const REPO = '/code/corpore';

const renderCard = ({ collapsed = false } = {}) => {
  const runs = [makeRun({ repo: REPO })];
  const [project] = projectsFrom({ runs, now: NOW, timeZone: 'UTC' });
  if (project === undefined) {
    throw new Error('No project');
  }
  return render(
    <ul>
      <ProjectCard
        project={project}
        current={false}
        collapsed={collapsed}
        actions={{ runs, now: NOW, readyIssues: {}, onAct: null, onResolve: null }}
        pinned={false}
        onChange={vi.fn()}
        onAttention={vi.fn()}
        onPin={vi.fn()}
      />
    </ul>,
  );
};

const card = () => screen.getByRole('link', { name: /^corpore/ });

describe('ProjectCard actions', () => {
  it('has an actions button for the card', () => {
    renderCard();

    expect(screen.getByRole('button', { name: 'Actions for corpore' })).toBeInTheDocument();
  });

  it('opens its menu with . on the focused card, and moves through it with the arrows', async () => {
    const { user } = renderCard();

    card().focus();
    await user.keyboard('.');

    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Copy run command' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Copy watch command' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await navigator.clipboard.readText()).toBe(
      'cd /code/corpore && sandwright run --issues --watch',
    );
  });

  it('opens its menu on right-click', async () => {
    const { user } = renderCard();

    await user.pointer({ keys: '[MouseRight]', target: card() });

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('has no actions on a collapsed card', () => {
    renderCard({ collapsed: true });

    expect(screen.queryByRole('button', { name: /^Actions/ })).toBeNull();
  });
});
