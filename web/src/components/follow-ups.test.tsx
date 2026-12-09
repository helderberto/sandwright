import { render, screen } from '@/test-support/testing-library';
import type { FollowUpItem } from '@/lib/types';

import { FollowUps } from './follow-ups';

const ITEM: FollowUpItem = {
  repo: '/home/me/app',
  number: 12,
  title: 'Check by hand: Sort (#670)',
  url: 'https://github.com/me/app/issues/12',
  runId: 'run-1',
  criteria: [
    { text: 'Run it on a Mac', done: true },
    { text: 'Read the copy', done: false },
  ],
};

describe('FollowUps', () => {
  describe('Rendering', () => {
    it('shows nothing when no follow-up is open', () => {
      render(<FollowUps followUps={[]} onFail={null} />);

      expect(screen.queryByRole('region', { name: 'Checks only you can make' })).toBeNull();
    });

    it('lists each follow-up with its checklist and a link to the issue', () => {
      render(<FollowUps followUps={[ITEM]} onFail={null} />);

      expect(screen.getByRole('link', { name: /Check by hand: Sort/ })).toHaveAttribute(
        'href',
        ITEM.url,
      );
      expect(screen.getByText('Run it on a Mac')).toBeInTheDocument();
      expect(screen.getByText('Done: Run it on a Mac')).toBeInTheDocument();
      expect(screen.getByText('To check: Read the copy')).toBeInTheDocument();
    });

    it('offers no It failed action where the page cannot write', () => {
      render(<FollowUps followUps={[ITEM]} onFail={null} />);

      expect(screen.queryByRole('button', { name: 'It failed' })).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('sends the note with It failed', async () => {
      const onFail = vi.fn(async () => undefined);
      const { user } = render(<FollowUps followUps={[ITEM]} onFail={onFail} />);

      await user.type(screen.getByLabelText('What failed'), 'Safari flips it');
      await user.click(screen.getByRole('button', { name: 'It failed' }));

      expect(onFail).toHaveBeenCalledWith('run-1', 'Safari flips it');
    });

    it('offers no action for a follow-up that names no run', () => {
      render(<FollowUps followUps={[{ ...ITEM, runId: null }]} onFail={vi.fn()} />);

      expect(screen.queryByRole('button', { name: 'It failed' })).toBeNull();
    });
  });
});
