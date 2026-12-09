import { keepMainGreen } from './keep-main-green.ts';

const FAILURE = { command: 'npm test', output: 'FAIL src/a.test.ts' };
const REVERT = 'https://github.com/o/r/pull/9';

const deps = (failure: typeof FAILURE | null = FAILURE) => ({
  check: vi.fn(async () => failure),
  revert: vi.fn(async () => REVERT),
  reopen: vi.fn(async () => {}),
});

describe('keepMainGreen', () => {
  it('reports a pass and touches nothing', async () => {
    const tools = deps(null);

    const result = await keepMainGreen({ by: 'sandwright', wasGreen: true }, tools);

    expect(result).toEqual({ passed: true });
    expect(tools.revert).not.toHaveBeenCalled();
    expect(tools.reopen).not.toHaveBeenCalled();
  });

  it('reverts a merge of ours that turned main red, and reopens the issue with the failure', async () => {
    const tools = deps();

    const result = await keepMainGreen({ by: 'sandwright', wasGreen: true }, tools);

    expect(result).toEqual({ passed: false, failed: FAILURE, revert: REVERT });
    expect(tools.reopen).toHaveBeenCalledWith({ failure: FAILURE, revert: REVERT });
  });

  it('only reports a person merge', async () => {
    const tools = deps();

    const result = await keepMainGreen({ by: 'person', wasGreen: true }, tools);

    expect(result).toEqual({ passed: false, failed: FAILURE, held: 'person' });
    expect(tools.revert).not.toHaveBeenCalled();
    expect(tools.reopen).not.toHaveBeenCalled();
  });

  it('does not revert when main was red before the merge', async () => {
    const tools = deps();

    const result = await keepMainGreen({ by: 'sandwright', wasGreen: false }, tools);

    expect(result).toEqual({ passed: false, failed: FAILURE, held: 'red' });
    expect(tools.revert).not.toHaveBeenCalled();
  });

  it('reports why a revert failed and leaves the issue closed', async () => {
    const tools = { ...deps(), revert: vi.fn().mockRejectedValue(new Error('conflict')) };

    const result = await keepMainGreen({ by: 'sandwright', wasGreen: true }, tools);

    expect(result.revert).toEqual(new Error('conflict'));
    expect(tools.reopen).not.toHaveBeenCalled();
  });
});
