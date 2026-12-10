import { detectStack } from './detect-stack.ts';

const pkg = (scripts: Record<string, string>, extra: object = {}) =>
  JSON.stringify({ scripts, ...extra });

describe('detectStack', () => {
  describe('the stack table', () => {
    it.each([
      ['Cargo.toml', ['cargo fetch'], ['cargo test']],
      ['uv.lock', ['uv sync'], ['uv run pytest']],
      ['poetry.lock', ['poetry install'], ['poetry run pytest']],
      ['requirements.txt', expect.arrayContaining(['python3 -m venv .venv']), expect.any(Array)],
      ['Gemfile', ['bundle install'], ['bundle exec rake test']],
      ['composer.json', ['composer install'], ['composer test']],
      ['app.csproj', ['dotnet restore'], ['dotnet test']],
      ['deno.json', [], ['deno test']],
    ])('proposes setup and checks for a repo with %s', (marker, setup, checks) => {
      expect(detectStack({ files: [marker], contents: {} })).toEqual({
        setup,
        copyToWorktree: [],
        checks,
      });
    });

    it('proposes setup and checks for each stack of a repo with several', () => {
      expect(detectStack({ files: ['go.mod', 'Cargo.toml'], contents: {} })).toEqual({
        setup: ['go mod download', 'cargo fetch'],
        copyToWorktree: [],
        checks: ['go vet ./...', 'go test ./...', 'cargo test'],
      });
    });

    it('adds a stack to a node repo', () => {
      const proposal = detectStack({
        files: ['package.json', 'go.mod'],
        contents: { 'package.json': pkg({ test: 'vitest' }) },
      });

      expect(proposal.setup).toEqual(['go mod download']);
      expect(proposal.checks).toEqual(['npm run test', 'go vet ./...', 'go test ./...']);
    });

    it('detects a stack the user adds', () => {
      const zig = {
        name: 'zig',
        markers: ['build.zig'],
        setup: ['zig build --fetch'],
        checks: ['zig build test'],
        cache: {},
        env: {},
        toolchainPaths: [],
        toolchainEnv: {},
        requires: [],
        installHint: '',
      };

      expect(detectStack({ files: ['src/build.zig'], contents: {} }, [zig])).toEqual({
        setup: ['zig build --fetch'],
        copyToWorktree: [],
        checks: ['zig build test'],
      });
    });
  });
});
