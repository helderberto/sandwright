import type { RunPass } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { RunPasses } from './run-passes';

const now = Date.parse('2026-01-10T10:15:00.000Z');

const first: RunPass = {
  number: 1,
  reason: 'first',
  prompt: 'Add dark mode.\n\n## Checks',
  startedAt: '2026-01-10T10:00:05.000Z',
  endedAt: '2026-01-10T10:06:05.000Z',
};

const passes: readonly RunPass[] = [
  first,
  {
    number: 2,
    reason: 'check-failed',
    prompt: 'Add dark mode.\n\n## A check failed\n\n*** in output',
    startedAt: '2026-01-10T10:07:00.000Z',
    endedAt: null,
  },
];

describe('RunPasses', () => {
  it('lists each pass with why it started and how long it took', () => {
    render(<RunPasses run={makeRun({ status: 'running', passes })} now={now} />);

    expect(screen.getByRole('button', { name: /pass 1.*first pass.*6m 00s/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /pass 2.*a check failed.*8m 00s/i })).toBeDefined();
  });

  it('names a continued run’s first pass', () => {
    const continued = [{ ...first, reason: 'continue' as const }];

    render(<RunPasses run={makeRun({ passes: continued })} now={now} />);

    expect(screen.getByRole('button', { name: /pass 1.*continued/i })).toBeDefined();
  });

  it('names a pass that took over from an agent whose context filled up', () => {
    const handedOff = [{ ...first, number: 2, reason: 'handoff' as const }];

    render(<RunPasses run={makeRun({ passes: handedOff })} now={now} />);

    expect(screen.getByRole('button', { name: /pass 2.*context filled up/i })).toBeDefined();
  });

  it('opens a pass to the prompt it got', async () => {
    const { user } = render(<RunPasses run={makeRun({ passes })} now={now} />);
    const second = screen.getByRole('button', { name: /pass 2/i });

    expect(screen.queryByText(/## A check failed/)).toBeNull();

    await user.click(second);

    expect(second.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/## A check failed/).textContent).toBe(passes[1]?.prompt);
  });

  it('renders nothing for a run recorded before passes were', () => {
    const { container } = render(<RunPasses run={makeRun()} now={now} />);

    expect(container.textContent).toBe('');
  });
});
