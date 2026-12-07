import { readyIssuesUrl } from './ready-issues-url.ts';

const READY = 'https://github.com/acme/corpore/issues?q=is%3Aissue+is%3Aopen+label%3Aagent-ready';

describe('readyIssuesUrl', () => {
  it.each([
    'git@github.com:acme/corpore.git',
    'git@github.com:acme/corpore',
    'https://github.com/acme/corpore.git',
    'https://github.com/acme/corpore',
    'https://user@github.com/acme/corpore.git',
    'ssh://git@github.com/acme/corpore.git',
    'git@github.com:acme/corpore.git\n',
  ])('links the agent-ready issues of %s', (remote) => {
    expect(readyIssuesUrl(remote)).toBe(READY);
  });

  it.each([
    'git@gitlab.com:acme/corpore.git',
    'https://github.com.evil.example/acme/corpore',
    'https://github.com/acme',
    'https://github.com/acme/corpore/extra',
    '/srv/git/corpore.git',
    '',
  ])('has no link for %s', (remote) => {
    expect(readyIssuesUrl(remote)).toBeNull();
  });
});
