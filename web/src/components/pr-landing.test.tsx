import { render, screen } from '@/test-support/render';

import { LandingNote, PrLanding } from './pr-landing';

const url = 'https://github.com/me/my-app/pull/84';

describe('PrLanding', () => {
  it('links a merged pull request with its number and state as text', () => {
    render(<PrLanding landing={{ kind: 'merged', number: 84, url }} />);

    const link = screen.getByRole('link', { name: 'PR #84 merged' });
    expect(link.getAttribute('href')).toBe(url);
    expect(link.textContent).toBe('#84 merged');
  });

  it('says an open pull request is open', () => {
    render(<PrLanding landing={{ kind: 'open', number: 84, url }} />);

    expect(screen.getByRole('link', { name: 'PR #84 open' })).toBeDefined();
  });

  it('says why a pull request was not merged', () => {
    render(
      <PrLanding
        landing={{ kind: 'notMerged', number: 84, url, reason: 'it conflicts in a.ts' }}
      />,
    );

    const link = screen.getByRole('link', { name: 'PR #84 not merged' });
    expect(link.title).toBe('Not merged: it conflicts in a.ts');
  });

  it('names a pull request without a number by its visible text', () => {
    render(<PrLanding landing={{ kind: 'open', number: null, url }} />);

    expect(screen.getByRole('link', { name: 'PR open' })).toHaveTextContent('PR open');
  });
});

describe('LandingNote', () => {
  it('says a run waiting for its batch lands when the batch ends', () => {
    render(<LandingNote landing={{ kind: 'waiting' }} />);

    expect(screen.getByText('Lands when the batch ends')).toBeDefined();
  });

  it('says nothing for a run with a pull request', () => {
    const { container } = render(<LandingNote landing={{ kind: 'open', number: 84, url }} />);

    expect(container.textContent).toBe('');
  });
});
