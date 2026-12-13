import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

import { TriageCard } from './triage-card';

vi.mock('@/hooks/use-runs');

describe('TriageCard', () => {
  const ASK =
    'The tests time out on main too. Someone needs to choose: memoize RunRow, a longer timeout, or fewer workers.';
  const blocked = makeRun({
    id: 'k',
    status: 'blocked',
    error: ASK,
    issue: { number: 17, title: 'Choose the agent' },
    issueUrl: 'https://github.com/o/r/issues/17',
    allowedActions: ['continue', 'retry', 'resolve', 'discard'],
  });

  it('shows the whole ask and links its issue', () => {
    render(
      <TriageCard
        run={blocked}
        position="1 of 1"
        onSkip={vi.fn()}
        canAct
        onStep={vi.fn()}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText(ASK)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Issue #17' })).toBeInTheDocument();
  });

  it('takes the answer at once and continues with it', async () => {
    const onStep = vi.fn();
    const { user } = render(
      <TriageCard
        run={blocked}
        position="1 of 1"
        onSkip={vi.fn()}
        canAct
        onStep={onStep}
        onOpen={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText('Your answer'), 'Memoize RunRow.');
    await user.click(screen.getByRole('button', { name: 'Continue with answer' }));

    expect(onStep).toHaveBeenCalledWith(
      { action: 'continue', id: 'k', note: 'Memoize RunRow.' },
      expect.stringContaining('Continuing'),
    );
  });

  it('opens the run for its log and changes', async () => {
    const onOpen = vi.fn();
    const { user } = render(
      <TriageCard
        run={blocked}
        position="1 of 1"
        onSkip={vi.fn()}
        canAct
        onStep={vi.fn()}
        onOpen={onOpen}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Details' }));

    expect(onOpen).toHaveBeenCalledWith('k');
  });

  describe('a green draft', () => {
    const green = makeRun({
      id: 'g',
      status: 'incomplete',
      prUrl: 'https://github.com/o/r/pull/9',
      allowedActions: ['ready', 'close', 'continue', 'resolve'],
      triage: {
        attention: true,
        needsYou: { action: 'Review', reason: 'Green draft: review it' },
        earlier: [],
        supersededBy: null,
      },
    });

    it('marks it ready with its main button, or closes it', async () => {
      const onStep = vi.fn();
      const { user } = render(
        <TriageCard
          run={green}
          position="1 of 1"
          onSkip={vi.fn()}
          canAct
          onStep={onStep}
          onOpen={vi.fn()}
        />,
      );

      await user.click(screen.getByRole('button', { name: 'Ready' }));
      await user.click(screen.getByRole('button', { name: 'Close' }));

      expect(onStep).toHaveBeenNthCalledWith(
        1,
        { action: 'ready', id: 'g' },
        expect.stringContaining('Marking ready'),
      );
      expect(onStep).toHaveBeenNthCalledWith(
        2,
        { action: 'close', id: 'g' },
        expect.stringContaining('Closing'),
      );
    });
  });
});
