import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { ProjectOverview } from './project-overview';

const REPO = '/work/app';
const FINISHED = { repo: REPO, finishedAt: '2026-01-01T10:00:00.000Z' } as const;

describe('ProjectOverview', () => {
  describe('Rendering', () => {
    it('marks one outcome per finished run, newest last', () => {
      render(
        <ProjectOverview
          onOpen={vi.fn()}
          project={REPO}
          runs={[
            makeRun({ ...FINISHED, id: 'a', status: 'done' }),
            makeRun({
              ...FINISHED,
              id: 'b',
              status: 'failed',
              finishedAt: '2026-01-01T11:00:00.000Z',
            }),
          ]}
        />,
      );
      expect(
        screen.getByRole('img', { name: 'Last 2 runs: done, needs attention' }),
      ).toBeInTheDocument();
    });

    it("shows the current batch's progress", () => {
      render(
        <ProjectOverview
          onOpen={vi.fn()}
          project={REPO}
          runs={[
            makeRun({ ...FINISHED, id: 'a', batchId: 'w1', status: 'done' }),
            makeRun({ repo: REPO, id: 'b', batchId: 'w1', status: 'running', finishedAt: null }),
          ]}
        />,
      );
      expect(screen.getByText('1 of 2 done')).toBeInTheDocument();
    });

    it('lists open branches: finished with commits, not merged', () => {
      render(
        <ProjectOverview
          onOpen={vi.fn()}
          project={REPO}
          runs={[
            makeRun({ ...FINISHED, id: 'a', status: 'done', branch: 'feat/open', commits: 2 }),
            makeRun({ ...FINISHED, id: 'b', status: 'done', branch: 'feat/none', commits: 0 }),
            makeRun({
              ...FINISHED,
              id: 'c',
              status: 'done',
              branch: 'feat/merged',
              commits: 1,
              prUrl: 'https://github.com/o/r/pull/3',
              batch: { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null },
            }),
          ]}
        />,
      );
      expect(screen.getByText('feat/open')).toBeInTheDocument();
      expect(screen.queryByText('feat/none')).not.toBeInTheDocument();
      expect(screen.queryByText('feat/merged')).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('renders only with a project chosen', () => {
      render(
        <ProjectOverview
          onOpen={vi.fn()}
          project={null}
          runs={[makeRun({ ...FINISHED, status: 'done' })]}
        />,
      );
      expect(screen.queryByRole('region', { name: 'Project overview' })).not.toBeInTheDocument();
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
  });
});
