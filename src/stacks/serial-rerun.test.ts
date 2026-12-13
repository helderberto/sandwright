import { BUILT_IN_STACKS } from './built-in-stacks.ts';
import { serialRerun } from './serial-rerun.ts';

const output = [
  ' FAIL  |integration| src/cli.integration.test.ts > cli > runs',
  ' FAIL  |integration| src/cli.integration.test.ts > cli > stops',
  ' FAIL  |integration| src/queue.integration.test.ts > queue > lists',
  ' Test Files  2 failed | 80 passed (82)',
].join('\n');

const withVitest = async () => ['vitest'];

describe('serialRerun', () => {
  it('reruns the failing test files once each, one at a time', async () => {
    await expect(
      serialRerun({ stacks: BUILT_IN_STACKS, output, dependencies: withVitest }),
    ).resolves.toBe(
      "npm exec -- vitest run --no-file-parallelism 'src/cli.integration.test.ts' 'src/queue.integration.test.ts'",
    );
  });

  it('has no rerun when no test file is named, and reads no dependencies', async () => {
    const dependencies = vi.fn(withVitest);

    await expect(
      serialRerun({ stacks: BUILT_IN_STACKS, output: 'error TS2322: bad type', dependencies }),
    ).resolves.toBeNull();
    expect(dependencies).not.toHaveBeenCalled();
  });

  it('has no rerun when no stack knows how', async () => {
    await expect(serialRerun({ stacks: [], output, dependencies: withVitest })).resolves.toBeNull();
  });

  it('has no rerun when the project does not depend on vitest', async () => {
    await expect(
      serialRerun({ stacks: BUILT_IN_STACKS, output, dependencies: async () => ['jest'] }),
    ).resolves.toBeNull();
  });

  it('refuses files outside the repo and quotes the ones it keeps', async () => {
    const hostile = [
      ' FAIL  ../outside.test.ts > a',
      ' FAIL  /etc/passwd.test.ts > a',
      ' FAIL  src/../../up.test.ts > a',
      ' FAIL  -c.test.ts > a',
      " FAIL  src/it's;rm.test.ts > a",
    ].join('\n');

    await expect(
      serialRerun({ stacks: BUILT_IN_STACKS, output: hostile, dependencies: withVitest }),
    ).resolves.toBe("npm exec -- vitest run --no-file-parallelism 'src/it'\\''s;rm.test.ts'");
  });

  it('has no rerun when every named file is refused', async () => {
    await expect(
      serialRerun({
        stacks: BUILT_IN_STACKS,
        output: ' FAIL  ../x.test.ts > a',
        dependencies: withVitest,
      }),
    ).resolves.toBeNull();
  });
});
