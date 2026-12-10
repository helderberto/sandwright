import { detectStack } from './detect-stack.ts';

const pkg = (scripts: Record<string, string>, extra: object = {}) =>
  JSON.stringify({ scripts, ...extra });

describe('detectStack', () => {
  it('proposes node_modules and the check scripts for an npm repo', () => {
    expect(
      detectStack({
        files: ['package.json', 'package-lock.json'],
        contents: { 'package.json': pkg({ typecheck: 'tsc', test: 'vitest' }) },
      }),
    ).toEqual({
      setup: [],
      copyToWorktree: ['node_modules'],
      checks: ['npm run typecheck', 'npm run test'],
    });
  });

  it('runs the checks with pnpm when a pnpm lockfile exists', () => {
    expect(
      detectStack({
        files: ['package.json', 'pnpm-lock.yaml'],
        contents: { 'package.json': pkg({ test: 'vitest' }) },
      }).checks,
    ).toEqual(['pnpm run test']);
  });

  it('copies each workspace package folder of a pnpm workspace', () => {
    const proposal = detectStack({
      files: [
        'package.json',
        'pnpm-lock.yaml',
        'pnpm-workspace.yaml',
        'apps/web/package.json',
        'apps/api/package.json',
        'packages/ui/package.json',
        'packages/ui/src/index.ts',
        'packages/ignored/package.json',
        'tools/x/package.json',
      ],
      contents: {
        'package.json': pkg({}),
        'pnpm-workspace.yaml':
          "packages:\n  - 'apps/*'\n  - \"packages/*\"\n  - '!packages/ignored'\n",
      },
    });

    expect(proposal.copyToWorktree).toEqual([
      'node_modules',
      'apps/api/node_modules',
      'apps/web/node_modules',
      'packages/ui/node_modules',
    ]);
  });

  it('reads workspaces from package.json, as a list or as an object', () => {
    const files = ['package.json', 'packages/a/package.json'];

    const asList = detectStack({
      files,
      contents: { 'package.json': pkg({}, { workspaces: ['packages/*'] }) },
    });
    const asObject = detectStack({
      files,
      contents: { 'package.json': pkg({}, { workspaces: { packages: ['packages/*'] } }) },
    });

    expect(asList.copyToWorktree).toEqual(['node_modules', 'packages/a/node_modules']);
    expect(asObject.copyToWorktree).toEqual(asList.copyToWorktree);
  });

  it('copies .env.example to .env in setup', () => {
    expect(
      detectStack({
        files: ['package.json', '.env.example'],
        contents: { 'package.json': pkg({}) },
      }).setup,
    ).toEqual(['cp .env.example .env']);
  });

  it('proposes go vet and go test for a Go module, and no folder to copy', () => {
    expect(detectStack({ files: ['go.mod', 'main.go'], contents: {} })).toEqual({
      setup: [],
      copyToWorktree: [],
      checks: ['go vet ./...', 'go test ./...'],
    });
  });

  it('proposes nothing for a repo it does not know', () => {
    expect(detectStack({ files: ['README.md'], contents: {} })).toEqual({
      setup: [],
      copyToWorktree: [],
      checks: [],
    });
  });

  it('skips a placeholder test script', () => {
    expect(
      detectStack({
        files: ['package.json'],
        contents: { 'package.json': pkg({ test: 'echo "Error: no test specified" && exit 1' }) },
      }).checks,
    ).toEqual([]);
  });
});
