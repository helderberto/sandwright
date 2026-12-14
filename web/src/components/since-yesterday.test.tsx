import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/render';

import { SinceYesterday } from './since-yesterday';

const now = Date.parse('2026-01-10T12:00:00.000Z');
const MERGE = { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null };
const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

const merged = makeRun({
  id: 'm1',
  status: 'done',
  batch: MERGE,
  issue: { number: 5, title: 'Dark mode' },
  prUrl: 'https://github.com/o/r/pull/9',
  finishedAt: hoursAgo(3),
  passes: [{ costUsd: 2 } as never],
});
const reverted = makeRun({
  id: 'r1',
  status: 'done',
  batch: MERGE,
  issue: { number: 9, title: 'Cache' },
  prUrl: 'https://github.com/o/r/pull/11',
  finishedAt: hoursAgo(6),
  revert: { url: 'https://github.com/o/r/pull/12', reason: 'npm test failed', at: hoursAgo(5) },
});

const strip = () => screen.getByRole('region', { name: 'Since yesterday' });

describe('SinceYesterday', () => {
  it('links each merged run to its pull request', () => {
    render(<SinceYesterday runs={[merged]} sightings={[]} now={now} />);

    expect(within(strip()).getByRole('link', { name: '#5 Dark mode' })).toHaveAttribute(
      'href',
      'https://github.com/o/r/pull/9',
    );
  });

  it('links each revert to its pull request, with the failed check', () => {
    render(<SinceYesterday runs={[reverted]} sightings={[]} now={now} />);

    const link = within(strip()).getByRole('link', { name: '#9 Cache' });
    expect(link).toHaveAttribute('href', 'https://github.com/o/r/pull/12');
    expect(within(strip()).getByText(/npm test failed/)).toBeInTheDocument();
  });

  it('lists flaky tests seen in the last 24 hours and the cost', () => {
    render(
      <SinceYesterday
        runs={[merged]}
        sightings={[
          { file: 'a.test.ts', runId: 'm1' },
          { file: 'old.test.ts', runId: 'gone' },
        ]}
        now={now}
      />,
    );

    expect(within(strip()).getByText('a.test.ts')).toBeInTheDocument();
    expect(within(strip()).queryByText('old.test.ts')).toBeNull();
    expect(within(strip()).getByText('Cost: $2.00, estimated, at list price')).toBeInTheDocument();
  });

  it('says so when nothing happened', () => {
    render(<SinceYesterday runs={[]} sightings={[]} now={now} />);

    expect(within(strip()).getByText('Nothing merged, reverted or flaky.')).toBeInTheDocument();
  });
});
