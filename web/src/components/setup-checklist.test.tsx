import { render, screen } from '@/test-support/render';

import { SetupChecklist } from './setup-checklist';

describe('SetupChecklist', () => {
  it('lists the problems first, each with its fix', () => {
    render(
      <SetupChecklist
        checks={[
          { label: 'gh', status: 'ok', detail: 'signed in', fix: null },
          { label: 'Labels', status: 'fail', detail: 'missing', fix: 'sandwright labels' },
        ]}
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Labels missing');
    expect(items[0]).toHaveTextContent('sandwright labels');
    expect(screen.getByLabelText('failing')).toBeInTheDocument();
  });
});
