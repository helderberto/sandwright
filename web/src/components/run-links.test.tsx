import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunLinks, RunSubject } from './run-links';

const issueRun = makeRun({
  issue: { number: 29, title: 'The run drawer' },
  issueUrl: 'https://github.com/me/my-app/issues/29',
});

describe('RunLinks', () => {
  it('links the issue', () => {
    render(<RunLinks run={issueRun} />);

    expect(screen.getByRole('link', { name: /issue #29/i })).toHaveProperty(
      'href',
      'https://github.com/me/my-app/issues/29',
    );
  });

  it('links the pull request once it exists', () => {
    render(<RunLinks run={{ ...issueRun, prUrl: 'https://github.com/me/my-app/pull/30' }} />);

    expect(screen.getByRole('link', { name: /pull request/i })).toHaveProperty(
      'href',
      'https://github.com/me/my-app/pull/30',
    );
  });

  it('shows each screenshot as an image served by the dashboard, linked to open it', () => {
    const evidence = [{ name: 'light-360-home.png' }, { name: 'dark 1280.png' }];

    render(<RunLinks run={{ ...issueRun, id: 'fix-1', evidence }} />);

    expect(screen.getByRole('img', { name: 'light-360-home.png' })).toHaveProperty(
      'src',
      expect.stringContaining('/api/runs/fix-1/evidence/light-360-home.png'),
    );
    expect(screen.getByRole('link', { name: 'dark 1280.png' })).toHaveProperty(
      'href',
      expect.stringContaining('/api/runs/fix-1/evidence/dark%201280.png'),
    );
  });

  it('shows no screenshots row without any', () => {
    render(<RunLinks run={issueRun} />);

    expect(screen.queryByText('Screenshots')).toBeNull();
  });

  it('shows no pull request link before one exists', () => {
    render(<RunLinks run={issueRun} />);

    expect(screen.queryByRole('link', { name: /pull request/i })).toBeNull();
  });

  it('shows the worktree path with a copy button', () => {
    render(<RunLinks run={makeRun()} />);

    expect(
      screen.getByText(
        '/Users/me/code/my-app/.sandwright/worktrees/sandwright-dark-mode-20260110-1000',
      ),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Copy worktree path' })).toBeDefined();
    expect(screen.queryByRole('link', { name: /issue/i })).toBeNull();
  });
});

describe('RunSubject', () => {
  it('links the issue number to the issue', () => {
    render(<RunSubject run={issueRun} />);

    expect(screen.getByRole('link', { name: 'issue #29' })).toHaveAttribute(
      'href',
      'https://github.com/me/my-app/issues/29',
    );
  });

  it('shows the issue number alone without its url', () => {
    render(<RunSubject run={{ ...issueRun, issueUrl: null }} />);

    expect(screen.getByText('issue #29')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('names a brief run', () => {
    render(<RunSubject run={makeRun()} />);

    expect(screen.getByText('brief')).toBeInTheDocument();
  });
});
