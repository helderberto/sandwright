import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { RunProgress } from './run-progress';

const now = Date.parse('2026-01-10T10:30:00.000Z');

const running = makeRun({ status: 'running', finishedAt: null });

describe('RunProgress', () => {
  it('shows a run setting up', () => {
    render(<RunProgress run={{ ...running, phase: 'setup' }} now={now} />);

    expect(screen.getByText('Setting up')).toBeDefined();
  });

  it('keeps the progress line off Clay', () => {
    render(<RunProgress run={{ ...running, phase: 'setup' }} now={now} />);

    expect(screen.getByText('Setting up').parentElement?.className).toContain('text-foreground');
    expect(screen.getByText('Setting up').parentElement?.className).not.toContain('status-running');
  });

  it('warns past half the idle limit, in words as well as colour', () => {
    render(
      <RunProgress
        run={{ ...running, phase: 'working', lastActivityAt: '2026-01-10T10:10:00.000Z' }}
        now={now}
      />,
    );

    expect(screen.getByText('quiet for 20m, fails at 30m').className).toContain(
      'text-status-incomplete',
    );
  });

  it("hides the agent's last step outside working", () => {
    render(
      <RunProgress
        run={{
          ...running,
          phase: 'checking',
          phaseDetail: 'npm test, 1 of 1',
          activity: 'Editing a.ts',
        }}
        now={now}
      />,
    );

    expect(screen.queryByText('Editing a.ts')).toBeNull();
  });

  it('shows nothing for a finished run', () => {
    const { container } = render(<RunProgress run={makeRun({ status: 'done' })} now={now} />);

    expect(container.textContent).toBe('');
  });
});
