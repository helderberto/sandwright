import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { RunBatch } from './run-batch';

const now = Date.parse('2026-01-10T10:15:00.000Z');
const batch = {
  position: 2,
  size: 8,
  merge: true,
  budgetEndsAt: '2026-01-10T11:00:00.000Z',
  budget: null,
};

describe('RunBatch', () => {
  it("shows the run's place in its batch and the budget left", () => {
    render(<RunBatch run={makeRun({ batch })} now={now} onOpen={() => {}} />);

    expect(screen.getByText('2 of 8')).toBeDefined();
    expect(screen.getByText('45m 00s left')).toBeDefined();
  });

  it('says a run merges when its checks pass', () => {
    render(<RunBatch run={makeRun({ batch })} now={now} onOpen={() => {}} />);

    expect(screen.getByText('Merges when checks pass')).toBeDefined();
  });

  it('says a run waits for review without merge', () => {
    render(
      <RunBatch run={makeRun({ batch: { ...batch, merge: false } })} now={now} onOpen={() => {}} />,
    );

    expect(screen.getByText('Waits for review')).toBeDefined();
  });

  it('says there is no budget when none was set', () => {
    render(
      <RunBatch
        run={makeRun({ batch: { ...batch, budgetEndsAt: null } })}
        now={now}
        onOpen={() => {}}
      />,
    );

    expect(screen.getByText('No budget')).toBeDefined();
  });

  it.each([
    ['retry', 'Retries'],
    ['continue', 'Continues'],
  ] as const)('links to the run a %s comes from', async (kind, verb) => {
    const lineage = { kind, runId: 'sandwright-dark-mode-20260109-1000' };
    const onOpen = vi.fn();

    const { user } = render(
      <RunBatch run={makeRun({ batch, lineage })} now={now} onOpen={onOpen} />,
    );
    await user.click(
      screen.getByRole('button', { name: `${verb} sandwright-dark-mode-20260109-1000` }),
    );

    expect(onOpen).toHaveBeenCalledWith('sandwright-dark-mode-20260109-1000');
  });

  it('shows no lineage for a first run', () => {
    render(<RunBatch run={makeRun({ batch })} now={now} onOpen={() => {}} />);

    expect(screen.queryByText(/^(Retries|Continues)/)).toBeNull();
  });

  it('says a resumed run was resumed after a restart, with the gap', () => {
    const resume = { count: 1, gapMs: 2 * 60 * 60 * 1000 + 5 * 60 * 1000 };

    render(<RunBatch run={makeRun({ batch, resume })} now={now} onOpen={() => {}} />);

    expect(screen.getByText('Resumed after restart, 2h 05m later')).toBeDefined();
  });

  it('says nothing of a restart for a run that was never resumed', () => {
    render(<RunBatch run={makeRun({ batch })} now={now} onOpen={() => {}} />);

    expect(screen.queryByText(/Resumed after restart/)).toBeNull();
  });

  it('renders nothing for a run recorded before batches were', () => {
    const { container } = render(<RunBatch run={makeRun()} now={now} onOpen={() => {}} />);

    expect(container.textContent).toBe('');
  });
});
