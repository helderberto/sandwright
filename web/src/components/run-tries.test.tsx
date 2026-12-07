import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { EarlierTries, RunTries, SupersededBadge } from './run-tries';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');

const retried = makeRun({
  status: 'failed',
  triage: {
    attention: true,
    earlier: [
      { id: 'run-b', status: 'stopped', queuedAt: '2026-01-10T10:00:00.000Z' },
      { id: 'run-a', status: 'incomplete', queuedAt: '2026-01-10T09:00:00.000Z' },
    ],
    supersededBy: null,
  },
});

const superseded = (supersededBy: { runId: string | null; url: string | null }) =>
  makeRun({ status: 'stopped', triage: { attention: false, earlier: [], supersededBy } });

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
    it('lists each earlier try with its outcome and time', () => {
      render(<RunTries run={retried} now={NOW} onOpen={vi.fn()} />);

      expect(screen.getByRole('button', { name: 'Open run-b: Stopped, 2h ago' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Open run-a: Incomplete, 3h ago' })).toBeVisible();
    });

    it('links a run superseded by a closed issue to the issue', () => {
      const url = 'https://github.com/me/app/issues/7';

      render(<RunTries run={superseded({ runId: null, url })} now={NOW} onOpen={vi.fn()} />);

      expect(screen.getByRole('link', { name: 'Closed issue' })).toHaveAttribute('href', url);
    });

    it('shows nothing for a first try nothing replaced', () => {
      const { container } = render(
        <RunTries run={makeRun({ status: 'failed' })} now={NOW} onOpen={vi.fn()} />,
      );

      expect(container).toBeEmptyDOMElement();
    });
  });

  describe('User Interactions', () => {
    it('opens an earlier try', async () => {
      const onOpen = vi.fn();
      const { user } = render(<RunTries run={retried} now={NOW} onOpen={onOpen} />);

      await user.click(screen.getByRole('button', { name: /Open run-a/ }));

      expect(onOpen).toHaveBeenCalledWith('run-a');
    });

    it('opens the run that superseded it, and links its pull request', async () => {
      const onOpen = vi.fn();
      const url = 'https://github.com/me/app/pull/7';
      const { user } = render(
        <RunTries run={superseded({ runId: 'run-2', url })} now={NOW} onOpen={onOpen} />,
      );

      expect(screen.getByRole('link', { name: 'Pull request' })).toHaveAttribute('href', url);
      await user.click(screen.getByRole('button', { name: 'Open run-2' }));

      expect(onOpen).toHaveBeenCalledWith('run-2');
    });
  });
});
