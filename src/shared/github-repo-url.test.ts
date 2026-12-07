import { githubRepoUrl } from './github-repo-url.ts';

describe('githubRepoUrl', () => {
  it.each([
    'git@github.com:acme/corpore.git',
    'git@github.com:acme/corpore',
    'https://github.com/acme/corpore.git',
    'https://user@github.com/acme/corpore.git',
    'ssh://git@github.com/acme/corpore.git',
    'git@github.com:acme/corpore.git\n',
  ])('reads the repo of %s', (remote) => {
    expect(githubRepoUrl(remote)).toBe('https://github.com/acme/corpore');
  });

  it.each([
    'git@gitlab.com:acme/corpore.git',
    'https://github.com.evil.example/acme/corpore',
    'https://github.com/acme/corpore/extra',
    '',
  ])('is null for %s', (remote) => {
    expect(githubRepoUrl(remote)).toBeNull();
  });
});
