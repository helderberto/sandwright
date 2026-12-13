import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { EarlierTries, RunTries, SupersededBadge } from './run-tries';

const retried = makeRun({
  status: 'failed',
  triage: {
    attention: true,
    needsYou: null,
    earlier: [
      { id: 'run-b', status: 'stopped', queuedAt: '2026-01-10T10:00:00.000Z' },
      { id: 'run-a', status: 'incomplete', queuedAt: '2026-01-10T09:00:00.000Z' },
    ],
    supersededBy: null,
  },
});

const superseded = (supersededBy: { runId: string | null; url: string | null }) =>
  makeRun({
    status: 'stopped',
    triage: { attention: false, needsYou: null, earlier: [], supersededBy },
  });

describe('SupersededBadge', () => {
  describe('Rendering', () => {
    it('marks a superseded run', () => {
      render(<SupersededBadge run={superseded({ runId: 'run-2', url: null })} />);

      expect(screen.getByText('Superseded')).toBeInTheDocument();
    });

    it('shows nothing for a run nothing replaced', () => {
      render(<SupersededBadge run={retried} />);

      expect(screen.queryByText('Superseded')).not.toBeInTheDocument();
    });
  });
});

describe('EarlierTries', () => {
  describe('Rendering', () => {
    it('counts the earlier tries of the task', () => {
      render(<EarlierTries run={retried} />);

      expect(screen.getByText('2 earlier tries')).toBeInTheDocument();
    });

    it('says try for one', () => {
      render(
        <EarlierTries
          run={{
            ...retried,
            triage: { ...retried.triage, earlier: retried.triage.earlier.slice(1) },
          }}
        />,
      );

      expect(screen.getByText('1 earlier try')).toBeInTheDocument();
    });

    it('shows nothing for a first try', () => {
      render(<EarlierTries run={makeRun({ status: 'failed' })} />);

      expect(screen.queryByText(/earlier/)).not.toBeInTheDocument();
    });
  });
});

describe('RunTries', () => {
  describe('Rendering', () => {
    it('links a run superseded by a closed issue to the issue', () => {
      const url = 'https://github.com/me/app/issues/7';

      render(<RunTries run={superseded({ runId: null, url })} onOpen={vi.fn()} />);

      expect(screen.getByRole('link', { name: 'Closed issue' })).toHaveAttribute('href', url);
    });

    it('shows nothing for a run nothing replaced', () => {
      const { container } = render(<RunTries run={retried} onOpen={vi.fn()} />);

      expect(container).toBeEmptyDOMElement();
    });
  });

  describe('User Interactions', () => {
    it('opens the run that superseded it, and links its pull request', async () => {
      const onOpen = vi.fn();
      const url = 'https://github.com/me/app/pull/7';
      const { user } = render(
        <RunTries run={superseded({ runId: 'run-2', url })} onOpen={onOpen} />,
      );

      expect(screen.getByRole('link', { name: 'Pull request' })).toHaveAttribute('href', url);
      await user.click(screen.getByRole('button', { name: 'Open run-2' }));

      expect(onOpen).toHaveBeenCalledWith('run-2');
    });
  });
});
