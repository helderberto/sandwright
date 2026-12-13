import type { CheckResult } from '#/doctor';
import { causeCleared, causeOfStreak, failingCheck } from './pause-cause.ts';

const check = (id: string, status: CheckResult['status']): CheckResult => ({
  id,
  label: id,
  status,
  detail: '',
  fix: null,
});

describe('causeOfStreak', () => {
  it('is the base branch when its checks fail before a run starts', () => {
    expect(
      causeOfStreak({
        cause: "error: `pnpm test` fails on the base branch main, so the run didn't start. fix it",
        runs: [],
      }),
    ).toEqual({ kind: 'base' });
  });

  it('is manual for any other cause', () => {
    expect(causeOfStreak({ cause: 'error: sandbox died', runs: [] })).toEqual({ kind: 'manual' });
  });
});

describe('failingCheck', () => {
  it('is the first failing check, warnings aside', () => {
    expect(failingCheck([check('a', 'warn'), check('b', 'fail'), check('c', 'fail')])?.id).toBe(
      'b',
    );
    expect(failingCheck([check('a', 'warn'), check('b', 'ok')])).toBeNull();
  });
});

describe('causeCleared', () => {
  const none = { doctor: undefined, baseCleared: undefined };

  it('clears a machine cause once its doctor check no longer fails', async () => {
    const cause = { kind: 'machine', check: 'vm' } as const;

    expect(await causeCleared({ cause, doctor: async () => [check('vm', 'ok')] })).toBe(true);
    expect(await causeCleared({ cause, doctor: async () => [check('vm', 'warn')] })).toBe(true);
    expect(await causeCleared({ cause, doctor: async () => [check('vm', 'fail')] })).toBe(false);
  });

  it('clears a base cause once base CI is green', async () => {
    expect(await causeCleared({ cause: { kind: 'base' }, baseCleared: async () => true })).toBe(
      true,
    );
    expect(await causeCleared({ cause: { kind: 'base' }, baseCleared: async () => false })).toBe(
      false,
    );
  });

  it('never clears a manual cause, or one with no check to run', async () => {
    expect(await causeCleared({ cause: { kind: 'manual' }, ...none })).toBe(false);
    expect(await causeCleared({ cause: { kind: 'machine', check: 'vm' }, ...none })).toBe(false);
    expect(await causeCleared({ cause: { kind: 'base' }, ...none })).toBe(false);
  });

  it('does not clear when the check itself throws', async () => {
    const doctor = async (): Promise<readonly CheckResult[]> => {
      throw new Error('ssh down');
    };

    expect(await causeCleared({ cause: { kind: 'machine', check: 'vm' }, doctor })).toBe(false);
  });
});
