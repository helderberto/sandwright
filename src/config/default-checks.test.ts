import { defaultChecks, defaultTestCommand } from './default-checks.ts';

describe('defaultTestCommand', () => {
  it("runs the given files with the project's test script", () => {
    expect(
      defaultTestCommand({ scripts: { test: 'vitest run' }, lockfiles: ['pnpm-lock.yaml'] }),
    ).toBe('pnpm run test -- {files}');
  });

  it('is null without a real test script', () => {
    expect(defaultTestCommand({ scripts: {}, lockfiles: [] })).toBeNull();
    expect(
      defaultTestCommand({ scripts: { test: 'echo "Error: no test specified"' }, lockfiles: [] }),
    ).toBeNull();
  });
});

describe('defaultChecks', () => {
  it("uses the project's typecheck and test scripts, like Sandcastle's templates", () => {
    expect(
      defaultChecks({
        scripts: { build: 'tsc', test: 'vitest run', typecheck: 'tsc --noEmit' },
        lockfiles: [],
      }),
    ).toEqual(['npm run typecheck', 'npm run test']);
  });

  it('uses only the scripts that exist', () => {
    expect(defaultChecks({ scripts: { test: 'jest' }, lockfiles: [] })).toEqual(['npm run test']);
  });

  it.each([
    ['pnpm-lock.yaml', 'pnpm run test'],
    ['yarn.lock', 'yarn run test'],
    ['bun.lock', 'bun run test'],
    ['bun.lockb', 'bun run test'],
    ['package-lock.json', 'npm run test'],
  ])('runs them with the package manager %s points to', (lockfile, command) => {
    expect(defaultChecks({ scripts: { test: 'x' }, lockfiles: [lockfile] })).toEqual([command]);
  });

  it("skips npm's placeholder test script, which always fails", () => {
    expect(
      defaultChecks({
        scripts: { test: 'echo "Error: no test specified" && exit 1' },
        lockfiles: [],
      }),
    ).toEqual([]);
  });

  it('finds no checks without scripts', () => {
    expect(defaultChecks({ scripts: {}, lockfiles: [] })).toEqual([]);
  });
});
