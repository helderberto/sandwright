import { makeRun } from '@/test-support/make-run';
import { render, screen } from '@/test-support/render';

import { ResolvedBadge, ResolvedReason } from './resolved-badge';

const resolved = makeRun({
  status: 'failed',
  resolvedAt: '2026-01-10T11:00:00.000Z',
  resolvedReason: 'fixed in 0.10.1',
});

describe('ResolvedBadge', () => {
  it('marks a resolved run', () => {
    render(<ResolvedBadge run={resolved} />);

    expect(screen.getByText('Resolved')).toBeInTheDocument();
  });

  it('shows nothing for a run that isn’t resolved', () => {
    render(<ResolvedBadge run={makeRun({ status: 'failed' })} />);

    expect(screen.queryByText('Resolved')).not.toBeInTheDocument();
  });
});

describe('ResolvedReason', () => {
  it('shows why the run was resolved', () => {
    render(<ResolvedReason run={resolved} />);

    expect(screen.getByText('Resolved: fixed in 0.10.1')).toBeInTheDocument();
  });

  it('shows nothing without a reason', () => {
    render(<ResolvedReason run={{ ...resolved, resolvedReason: null }} />);

    expect(screen.queryByText(/Resolved/)).not.toBeInTheDocument();
  });
});
