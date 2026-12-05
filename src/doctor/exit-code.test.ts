import { exitCode } from './exit-code.ts';
import { fail, ok, warn } from './result.ts';

describe('exitCode', () => {
  it('is 1 when any check fails', () => {
    expect(
      exitCode([
        ok({ id: 'a', label: 'A', detail: '' }),
        fail({ id: 'b', label: 'B', detail: '', fix: 'x' }),
      ]),
    ).toBe(1);
  });

  it('is 0 with only passes and warnings', () => {
    expect(
      exitCode([
        ok({ id: 'a', label: 'A', detail: '' }),
        warn({ id: 'b', label: 'B', detail: '', fix: 'x' }),
      ]),
    ).toBe(0);
    expect(exitCode([])).toBe(0);
  });
});
