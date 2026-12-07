import { planCommands } from './plan-commands.ts';

const checks = ['npm run lint', 'npm run typecheck', 'npm test'];

describe('planCommands', () => {
  it('runs only the tests related to the changed files with vitest, then the other checks', () => {
    expect(
      planCommands({ checks, testScript: 'vitest run', files: ['src/a.ts', "it's.ts"] }),
    ).toEqual([
      "node_modules/.bin/vitest related --run --passWithNoTests 'src/a.ts' 'it'\\''s.ts'",
      'npm run lint',
      'npm run typecheck',
    ]);
  });

  it('finds related tests with jest', () => {
    expect(
      planCommands({ checks: ['pnpm run test'], testScript: 'jest', files: ['a.ts'] }),
    ).toEqual(["node_modules/.bin/jest --findRelatedTests --passWithNoTests 'a.ts'"]);
  });

  it('runs the test check whole when its runner has no related mode', () => {
    expect(planCommands({ checks, testScript: 'mocha', files: ['a.ts'] })).toEqual([
      'npm test',
      'npm run lint',
      'npm run typecheck',
    ]);
  });

  it('keeps checks that run no test script as they are', () => {
    expect(
      planCommands({ checks: ['cargo test'], testScript: undefined, files: ['a.rs'] }),
    ).toEqual(['cargo test']);
  });
});
