import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { RunTimeline } from './run-timeline';

const now = Date.parse('2026-01-10T10:30:00.000Z');

const timeline = [
  { phase: 'setup', since: '2026-01-10T10:00:00.000Z' },
  { phase: 'working', since: '2026-01-10T10:02:00.000Z' },
  { phase: 'checking', since: '2026-01-10T10:20:00.000Z' },
] as const;

const items = () =>
  within(screen.getByRole('list', { name: 'Phases' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

describe('RunTimeline', () => {
  it('lists each phase with how long it took, the last running until now', () => {
    render(
      <RunTimeline run={makeRun({ status: 'running', finishedAt: null, timeline })} now={now} />,
    );

    expect(items()).toEqual(['Setting up2m 00s', 'Working18m 00s', 'Checking10m 00s']);
  });

  it('ends the last phase when the run finished', () => {
    render(
      <RunTimeline
        run={makeRun({ status: 'done', finishedAt: '2026-01-10T10:21:30.000Z', timeline })}
        now={now}
      />,
    );

    expect(items().at(-1)).toBe('Checking1m 30s');
  });

  it('shows nothing for a run recorded before phases were', () => {
    const { container } = render(<RunTimeline run={makeRun({ timeline: [] })} now={now} />);

    expect(container.textContent).toBe('');
  });
});
