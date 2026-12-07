import { checkBash } from './check-bash.ts';

const cwd = '/w/repo';

describe('checkBash', () => {
  it.each([
    ['git commit --no-verify -m x', '--no-verify'],
    ['git push origin HEAD', 'git push'],
    ['git -C /w/repo push', 'git push'],
    ['npm test && git push', 'git push'],
    ['gh pr create', '`gh`'],
    ['echo x | gh issue comment 1', '`gh`'],
    ['rm -rf /', 'rm -rf'],
    ['rm -rf ~/code', 'rm -rf'],
    ['rm -fr ../other', 'rm -rf'],
    ['rm -r -f "$HOME"', 'rm -rf'],
    ['rm -rf .', 'rm -rf'],
    ['echo x > .github/ci.yml', '.github/'],
  ])('refuses %s', (command, rule) => {
    expect(checkBash({ command, cwd })).toContain(rule);
  });

  it.each([
    'git commit -m "push the fix"',
    'git status',
    'npm test',
    'echo gh',
    'rm -rf node_modules dist',
    'rm -rf /w/repo/coverage',
    'rm file.txt',
    'rm -r ../other',
  ])('allows %s', (command) => {
    expect(checkBash({ command, cwd })).toBeNull();
  });
});
