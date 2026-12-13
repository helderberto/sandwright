import { BUILT_IN_STACKS } from './built-in-stacks.ts';
import { serialRerun } from './serial-rerun.ts';

const output = [
  ' FAIL  |integration| src/cli.integration.test.ts > cli > runs',
  ' FAIL  |integration| src/cli.integration.test.ts > cli > stops',
  ' FAIL  |integration| src/queue.integration.test.ts > queue > lists',
  ' Test Files  2 failed | 80 passed (82)',
].join('\n');

describe('serialRerun', () => {
  it('reruns the failing test files once each, one at a time', () => {
    expect(serialRerun({ stacks: BUILT_IN_STACKS, output })).toBe(
      'npm exec -- vitest run --no-file-parallelism src/cli.integration.test.ts src/queue.integration.test.ts',
    );
  });

  it('has no rerun when no test file is named', () => {
    expect(serialRerun({ stacks: BUILT_IN_STACKS, output: 'error TS2322: bad type' })).toBeNull();
  });

  it('has no rerun when no stack knows how', () => {
    expect(serialRerun({ stacks: [], output })).toBeNull();
  });
});
