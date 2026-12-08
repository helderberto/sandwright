import { render, screen, within } from '@/test-support/render';

import { BatchQueues } from './batch-queues';

const batch = (id: string, argv: readonly string[]) => ({
  id,
  repo: '/code/app',
  argv,
  addedAt: '2026-12-08T10:00:00.000Z',
});

describe('BatchQueues', () => {
  describe('Rendering', () => {
    it('lists each repo’s queued batches in order, with its runner', () => {
      render(
        <BatchQueues
          queues={[
            {
              repo: '/code/app',
              runner: 4242,
              batches: [
                batch('a1b2c3', ['run', '--issues', '160']),
                batch('d4e5f6', ['continue', 'hpc5m0']),
              ],
            },
          ]}
        />,
      );
      const list = screen.getByRole('list', { name: 'app queued batches' });
      const items = within(list).getAllByRole('listitem');
      expect(items.map((item) => item.textContent)).toEqual([
        'run --issues 160',
        'continue hpc5m0',
      ]);
      expect(screen.getByText('Batch queue · app')).toBeInTheDocument();
      expect(screen.getByText('runner pid 4242')).toBeInTheDocument();
    });

    it('says how to start a queue nobody runs', () => {
      render(
        <BatchQueues
          queues={[
            { repo: '/code/app', runner: null, batches: [batch('a1b2c3', ['run', '--pr', '7'])] },
          ]}
        />,
      );
      expect(screen.getByText('waiting: sandwright queue run')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('shows nothing when no batch is queued', () => {
      render(<BatchQueues queues={[]} />);
      expect(screen.queryByText(/Batch queue/)).not.toBeInTheDocument();
    });
  });
});
