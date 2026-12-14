import type { IssueQueue, QueueEntry } from '@/lib/types';
import { render, screen, within } from '@/test-support/render';

import { UpNext } from './up-next';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');

const entry = (overrides: Partial<QueueEntry>): QueueEntry => ({
  number: 1,
  title: 'Title',
  url: 'https://github.com/acme/app/issues/1',
  priority: 'normal',
  blockers: [],
  ...overrides,
});

const queue = (overrides: Partial<IssueQueue> = {}): IssueQueue => ({
  repo: '/code/app',
  checkedAt: '2026-12-07T11:55:00.000Z',
  ready: [
    entry({ number: 12, title: 'Sort the table', priority: 'high' }),
    entry({ number: 7, title: 'Fix login' }),
    entry({ number: 3, title: 'Tidy logs', priority: 'low' }),
  ],
  blocked: [entry({ number: 140, title: 'Paging', blockers: [12, 7] })],
  ...overrides,
});

const upNext = () => screen.getByRole('region', { name: 'Up next' });

describe('UpNext', () => {
  describe('Rendering', () => {
    it('lists ready issues in the order they run, with their priority', () => {
      render(<UpNext queues={[queue()]} project={null} now={NOW} />);

      const ready = within(upNext()).getByRole('list', { name: 'app ready issues' });
      const items = within(ready).getAllByRole('listitem');
      expect(items.map((item) => item.textContent)).toEqual([
        '#12Sort the tablehigh',
        '#7Fix login',
        '#3Tidy logslow',
      ]);
      expect(within(items[0] as HTMLElement).getByRole('link', { name: '#12' })).toHaveAttribute(
        'href',
        'https://github.com/acme/app/issues/1',
      );
      expect(within(upNext()).getByText('checked 5m ago')).toBeInTheDocument();
    });

    it('lists blocked issues with what they wait for', () => {
      render(<UpNext queues={[queue()]} project={null} now={NOW} />);

      const blocked = within(upNext()).getByRole('list', { name: 'app blocked issues' });
      expect(within(blocked).getByRole('listitem')).toHaveTextContent(
        '#140Pagingwaits for #12, #7',
      );
    });
  });

  describe('Chores', () => {
    it('shows a chore that is due now', () => {
      const chore = { brief: 'chores/deps.md', at: '2026-12-07T00:00:00.000Z' };
      render(<UpNext queues={[queue({ chore })]} project={null} now={NOW} />);

      expect(within(upNext()).getByText('Next chore: chores/deps.md, due now')).toBeInTheDocument();
    });

    it('shows when a coming chore is due, even with no issue ready', () => {
      const chore = { brief: 'chores/deps.md', at: '2026-12-08T00:00:00.000Z' };
      render(
        <UpNext queues={[queue({ ready: [], blocked: [], chore })]} project={null} now={NOW} />,
      );

      const due = new Date(chore.at).toLocaleString([], {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      expect(
        within(upNext()).getByText(`Next chore: chores/deps.md, due ${due}`),
      ).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it("shows only the selected project's queue", () => {
      render(
        <UpNext queues={[queue(), queue({ repo: '/code/api' })]} project="/code/api" now={NOW} />,
      );

      expect(within(upNext()).getByRole('list', { name: 'api ready issues' })).toBeInTheDocument();
      expect(within(upNext()).queryByRole('list', { name: 'app ready issues' })).toBeNull();
    });

    it('renders nothing without agent-ready issues', () => {
      render(<UpNext queues={[queue({ ready: [], blocked: [] })]} project={null} now={NOW} />);

      expect(screen.queryByRole('region', { name: 'Up next' })).toBeNull();
    });

    it('says when nothing is ready, only blocked', () => {
      render(<UpNext queues={[queue({ ready: [] })]} project={null} now={NOW} />);

      expect(within(upNext()).getByText('Nothing ready to run.')).toBeInTheDocument();
    });
  });
});
