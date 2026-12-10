import { taskChecks } from './task-checks.ts';

describe('taskChecks', () => {
  it('reads recipes with arguments and dependencies from a justfile', () => {
    expect(taskChecks({ justfile: 'lint: build\n  true\ntest *args:\n  true\n' })).toEqual([
      'just lint',
      'just test',
    ]);
  });

  it('reads a capitalised Justfile', () => {
    expect(taskChecks({ Justfile: 'check:\n  true\n' })).toEqual(['just check']);
  });

  it('prefers the Makefile', () => {
    expect(taskChecks({ Makefile: 'test:\n\ttrue\n', justfile: 'lint:\n  true\n' })).toEqual([
      'make test',
    ]);
  });

  it('names nothing when no target matches', () => {
    expect(taskChecks({ Makefile: 'build:\n\ttrue\n' })).toEqual([]);
  });
});
