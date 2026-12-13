import { makeRun } from '#/test-support';
import { render, screen, within } from '@/test-support/testing-library';

import { PhoneInbox } from './phone-inbox';

const asks = makeRun({ id: 'a', name: 'ask', status: 'blocked', error: 'Pick a timeout.' });
const failed = (id: string) => makeRun({ id, name: `fail-${id}`, status: 'failed', error: null });

const setup = (canAct = true) => {
  const props = { onPick: vi.fn(), onReview: vi.fn(), onStepAll: vi.fn() };
  const view = render(
    <PhoneInbox runs={[asks, failed('f1'), failed('f2')]} canAct={canAct} {...props} />,
  );
  return { ...view, ...props };
};

describe('PhoneInbox', () => {
  it('lists what asks you apart from what retries, with each question', () => {
    setup();

    const asking = screen.getByRole('region', { name: 'Asks you' });
    expect(within(asking).getByText('Pick a timeout.')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Retry' })).getAllByRole('button', {
        name: /fail-/,
      }),
    ).toHaveLength(2);
  });

  it('says why a run with no error needs you', () => {
    setup();

    expect(
      within(screen.getByRole('region', { name: 'Retry' })).getAllByText('Run failed'),
    ).toHaveLength(2);
  });

  it('opens the run tapped', async () => {
    const { user, onPick } = setup();

    await user.click(screen.getByRole('button', { name: /ask/ }));

    expect(onPick).toHaveBeenCalledWith('a');
  });

  it('starts the one-by-one review', async () => {
    const { user, onReview } = setup();

    await user.click(screen.getByRole('button', { name: 'Review one by one' }));

    expect(onReview).toHaveBeenCalledTimes(1);
  });

  it('retries a whole section in one tap, but answers questions one at a time', async () => {
    const { user, onStepAll } = setup();

    await user.click(screen.getByRole('button', { name: 'Retry all 2' }));

    expect(onStepAll).toHaveBeenCalledWith('retry', ['f1', 'f2']);
    expect(screen.queryByRole('button', { name: /Continue all/ })).toBeNull();
  });

  it('offers no bulk step to a phone that cannot act', () => {
    setup(false);

    expect(screen.queryByRole('button', { name: /all 2/ })).toBeNull();
  });
});
