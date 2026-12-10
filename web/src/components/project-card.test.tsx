import { projectsFrom } from '#/run-view';
import type { MachineWatch, RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { ProjectCard } from './project-card';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');
const REPO = '/code/corpore';
const DONE = {
  queuedAt: '2026-12-07T10:00:00.000Z',
  startedAt: '2026-12-07T10:00:00.000Z',
  finishedAt: '2026-12-07T11:00:00.000Z',
};

const renderCard = (
  runs: readonly RunRecord[],
  options: { readonly watches?: readonly MachineWatch[]; readonly collapsed?: boolean } = {},
) => {
  const [project] = projectsFrom({ runs, now: NOW, watches: options.watches, timeZone: 'UTC' });
  if (project === undefined) {
    throw new Error('No project');
  }
  const onChange = vi.fn();
  const onAttention = vi.fn();
  return {
    onChange,
    onAttention,
    ...render(
      <ul>
        <ProjectCard
          project={project}
          current={false}
          collapsed={options.collapsed ?? false}
          actions={{ runs, now: NOW, readyIssues: {}, onAct: null, onResolve: null }}
          pinned={false}
          onChange={onChange}
          onAttention={onAttention}
          onPin={vi.fn()}
        />
      </ul>,
    ),
  };
};

const card = () => screen.getByRole('link', { name: /^corpore/ });

describe('ProjectCard', () => {
  describe('Rendering', () => {
    it('shows Running with the live pulse, its agents and phase', () => {
      renderCard([makeRun({ repo: REPO, status: 'running', phase: 'checking', finishedAt: null })]);
      expect(card()).toHaveTextContent('Running');
      expect(card()).toHaveTextContent('1 agent · checking');
      expect(screen.getByRole('img', { name: 'Live' })).toBeInTheDocument();
    });

    it('shows Watching with its next check', () => {
      renderCard([makeRun({ repo: REPO, batchId: 'w1', ...DONE })], {
        watches: [
          {
            batchId: 'w1',
            nextCheckAt: '2026-12-07T12:04:00.000Z',
            repo: '/r',
            dailyBudgetMs: null,
          },
        ],
      });
      expect(card()).toHaveTextContent('Watching');
      expect(card()).toHaveTextContent('next check in 4m');
    });

    it('shows Paused until the plan limit resets', () => {
      renderCard([
        makeRun({
          repo: REPO,
          status: 'paused',
          finishedAt: null,
          resumesAt: '2026-12-07T18:00:00.000Z',
        }),
      ]);
      expect(card()).toHaveTextContent('Paused');
      expect(card()).toHaveTextContent('until 18:00');
    });

    it('shows Needs you with its runs and causes', () => {
      renderCard([makeRun({ repo: REPO, status: 'failed', error: 'boom', ...DONE })]);
      expect(card()).toHaveTextContent('1 run, 1 cause');
      expect(screen.getByRole('link', { name: /Needs you/ })).toBeInTheDocument();
    });

    it('makes the Needs you link at least 24px tall, 44px on touch', () => {
      renderCard([makeRun({ repo: REPO, status: 'failed', error: 'boom', ...DONE })]);
      const pill = screen.getByRole('link', { name: /Needs you/ });
      expect(pill).toHaveClass('h-6', 'pointer-coarse:h-11');
      expect(pill).not.toHaveClass('h-5');
    });

    it('shows Idle with its latest run', () => {
      renderCard([makeRun({ repo: REPO, issue: { number: 84, title: 'Rail' }, ...DONE })]);
      expect(card()).toHaveTextContent('Idle');
      expect(card()).toHaveTextContent('#84 done · 1h ago');
    });

    it('describes the outcome strip in text', () => {
      renderCard([
        makeRun({ id: 'a', name: 'a.md', repo: REPO, ...DONE }),
        makeRun({
          id: 'b',
          name: 'b.md',
          repo: REPO,
          status: 'stopped',
          ...DONE,
          finishedAt: '2026-12-07T11:30:00.000Z',
        }),
      ]);
      expect(screen.getByRole('img', { name: 'Last 2 runs: done, stopped' })).toBeInTheDocument();
    });

    it('shows only the badge and its count when collapsed', () => {
      renderCard([makeRun({ repo: REPO, status: 'failed', error: 'boom', ...DONE })], {
        collapsed: true,
      });
      expect(card()).toHaveAccessibleName('corpore, Needs you, 1');
      expect(card()).toHaveTextContent('CO1');
    });
  });

  describe('User Interactions', () => {
    it('opens the project when the card is clicked', async () => {
      const { user, onChange } = renderCard([makeRun({ repo: REPO, ...DONE })]);
      await user.click(card());
      expect(onChange).toHaveBeenCalledWith(REPO);
    });

    it('opens the project on Needs attention from the Needs you pill', async () => {
      const { user, onAttention, onChange } = renderCard([
        makeRun({ repo: REPO, status: 'failed', error: 'boom', ...DONE }),
      ]);
      const pill = screen.getByRole('link', { name: /Needs you/ });
      expect(pill).toHaveAttribute('href', `?project=${encodeURIComponent(REPO)}&tab=attention`);
      await user.click(pill);
      expect(onAttention).toHaveBeenCalledWith(REPO);
      expect(onChange).not.toHaveBeenCalled();
    });
  });
});
