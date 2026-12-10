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

  it('proposes go mod download, go vet and go test for a Go module, and no folder to copy', () => {
    expect(detectStack({ files: ['go.mod', 'main.go'], contents: {} })).toEqual({
      setup: ['go mod download'],
      copyToWorktree: [],
      checks: ['go vet ./...', 'go test ./...'],
    });
  });

  it('runs go mod download before copying .env.example in a Go module', () => {
    expect(detectStack({ files: ['go.mod', '.env.example'], contents: {} }).setup).toEqual([
      'go mod download',
      'cp .env.example .env',
    ]);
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

  describe('Makefile targets', () => {
    const makefile = [
      '.PHONY: lint test',
      'BIN := x',
      '%.o: %.c',
      '\tcc $<',
      'test:',
      '\tgo test ./...',
      'lint: deps',
      '\tgolangci-lint run',
      'build:',
      '',
    ].join('\n');

    it('proposes make targets in typecheck, lint, test order, ahead of the Go defaults', () => {
      expect(
        detectStack({ files: ['go.mod', 'Makefile'], contents: { Makefile: makefile } }).checks,
      ).toEqual(['make lint', 'make test']);
    });

    it('beats the npm scripts too', () => {
      expect(
        detectStack({
          files: ['package.json', 'Makefile'],
          contents: {
            'package.json': pkg({ test: 'vitest' }),
            Makefile: 'typecheck:\n\ttsc\ntest:\n\tvitest\n',
          },
        }).checks,
      ).toEqual(['make typecheck', 'make test']);
    });

    it('uses check only when no other target is there', () => {
      expect(
        detectStack({ files: ['Makefile'], contents: { Makefile: 'check:\n\ttrue\n' } }).checks,
      ).toEqual(['make check']);
      expect(
        detectStack({
          files: ['Makefile'],
          contents: { Makefile: 'check:\n\ttrue\ntest:\n\ttrue\n' },
        }).checks,
      ).toEqual(['make test']);
    });

    it('falls back to the stack defaults when no target matches', () => {
      expect(
        detectStack({ files: ['go.mod', 'Makefile'], contents: { Makefile: 'build:\n\ttrue\n' } })
          .checks,
      ).toEqual(['go vet ./...', 'go test ./...']);
    });
  });

  describe('justfile recipes', () => {
    it('proposes just recipes, and a Makefile still wins', () => {
      const justfile = 'set shell := ["bash", "-c"]\nlint:\n  true\ntest *args:\n  true\n';

      expect(
        detectStack({ files: ['Cargo.toml', 'justfile'], contents: { justfile } }).checks,
      ).toEqual(['just lint', 'just test']);
      expect(
        detectStack({
          files: ['justfile', 'Makefile'],
          contents: { justfile, Makefile: 'test:\n\ttrue\n' },
        }).checks,
      ).toEqual(['make test']);
    });
  });
});
