import { checkShellWrite } from './check-shell-write.ts';

const cwd = '/w/repo';

describe('checkShellWrite', () => {
  it.each([
    ['echo x > .github/workflows/ci.yml', '.github/'],
    ['echo x >> CHANGELOG.md', 'changes/<issue>-<section>.md'],
    ['echo {} 1>eslint-suppressions.json', 'eslint-suppressions.json'],
    ['printf x | tee -a CHANGELOG.md', 'changes/<issue>-<section>.md'],
    ["sed -i '' 's/a/b/' .github/workflows/ci.yml", '.github/'],
    ['sed -i.bak s/a/b/ eslint-suppressions.json', 'eslint-suppressions.json'],
    ["perl -pi -e 's/a/b/' CHANGELOG.md", 'changes/<issue>-<section>.md'],
    ['cp /tmp/ci.yml .github/workflows/ci.yml', '.github/'],
    ['mv .github/workflows/ci.yml /tmp/ci.yml', '.github/'],
    ['rm eslint-suppressions.json', 'eslint-suppressions.json'],
    ['install -m 644 /tmp/x /w/repo/.github/x', '.github/'],
    ['ln -sf /tmp/x CHANGELOG.md', 'changes/<issue>-<section>.md'],
    ['git checkout -- .github/workflows/ci.yml', '.github/'],
    ['git restore CHANGELOG.md', 'changes/<issue>-<section>.md'],
    [`python3 -c "open('.github/ci.yml', 'w').write('x')"`, '.github/'],
    [`node -e "require('fs').writeFileSync('CHANGELOG.md', 'x')"`, 'changes/<issue>-<section>.md'],
    ['npm test && cp /tmp/x "eslint-suppressions.json"', 'eslint-suppressions.json'],
  ])('refuses %s', (command, rule) => {
    expect(checkShellWrite({ command, cwd })).toContain(rule);
  });

  it.each([
    'cat CHANGELOG.md',
    'grep -r node .github/',
    'git diff -- .github/ CHANGELOG.md',
    'cat eslint-suppressions.json > /tmp/s.json',
    'cp .github/workflows/ci.yml /tmp/ci.yml',
    'npm test 2>&1 | tee /tmp/out.log',
    "sed -n '1,5p' CHANGELOG.md",
    'git checkout -b fix',
    'echo x > changes/136-fixed.md',
    `node -e "console.log(1)"`,
  ])('allows %s', (command) => {
    expect(checkShellWrite({ command, cwd })).toBeNull();
  });
});
