import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

import { PhoneRunLinks } from './phone-run-links';

const ISSUE = 'https://github.com/o/r/issues/17';
const PR = 'https://github.com/o/r/pull/221';

describe('PhoneRunLinks', () => {
  it('links the issue, the pull request and its changes', () => {
    render(
      <PhoneRunLinks
        run={makeRun({ issue: { number: 17, title: 't' }, issueUrl: ISSUE, prUrl: PR })}
      />,
    );

    expect(screen.getByRole('link', { name: 'Issue #17' })).toHaveAttribute('href', ISSUE);
    expect(screen.getByRole('link', { name: 'PR #221' })).toHaveAttribute('href', PR);
    expect(screen.getByRole('link', { name: 'Changes' })).toHaveAttribute('href', `${PR}/files`);
  });

  it('links the pull request that replaced the run', () => {
    render(
      <PhoneRunLinks
        run={makeRun({
          triage: {
            attention: false,
            needsYou: null,
            earlier: [],
            supersededBy: { runId: 'b', url: PR },
          },
        })}
      />,
    );

    expect(screen.getByRole('link', { name: 'Replaced by PR #221' })).toHaveAttribute('href', PR);
  });

  it('links a closed issue once', () => {
    render(
      <PhoneRunLinks
        run={makeRun({
          issue: { number: 17, title: 't' },
          issueUrl: ISSUE,
          triage: {
            attention: false,
            needsYou: null,
            earlier: [],
            supersededBy: { runId: null, url: ISSUE },
          },
        })}
      />,
    );

    expect(screen.getAllByRole('link', { name: /Issue #17/ })).toHaveLength(1);
  });

  it('shows nothing for a run with nothing to link', () => {
    const { container } = render(<PhoneRunLinks run={makeRun({ issueUrl: null, prUrl: null })} />);

    expect(container).toBeEmptyDOMElement();
  });
});
