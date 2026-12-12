import { PlanLimitError, type Fallback, type Outcome } from '#/shared';
import { handoverReason } from './handover-reason.ts';

const NOW = new Date('2026-12-05T10:00:00.000Z');
const FALLBACK: Fallback = {
  agents: ['claude-code', 'codex'],
  afterMs: 30 * 60_000,
  onBlocked: false,
};
const run = { fallback: FALLBACK, earlier: undefined, first: true };
const incomplete: Outcome = { commits: 1, completed: false };

describe('handoverReason', () => {
  describe('at the plan limit', () => {
    it('hands over when the reset is further than fallbackAfter', () => {
      const result = new PlanLimitError({ resetAt: '2026-12-05T13:00:00.000Z' });

      expect(handoverReason({ result, run, now: NOW })).toBe(
        'its plan limit resets at 2026-12-05T13:00:00.000Z',
      );
    });

    it('waits when the reset is within fallbackAfter', () => {
      const result = new PlanLimitError({ resetAt: '2026-12-05T10:20:00.000Z' });

      expect(handoverReason({ result, run, now: NOW })).toBeNull();
    });

    it('hands over when the agent gave no reset time', () => {
      const result = new PlanLimitError({ resetAt: null });

      expect(handoverReason({ result, run, now: NOW })).toBe(
        'its plan limit stopped it, with no reset time',
      );
    });

    it('hands over on a fallback agent however soon the reset, since only the first agent pauses', () => {
      const result = new PlanLimitError({ resetAt: '2026-12-05T10:20:00.000Z' });

      expect(handoverReason({ result, run: { ...run, first: false }, now: NOW })).toBe(
        'its plan limit resets at 2026-12-05T10:20:00.000Z',
      );
    });
  });

  describe('on a failing check', () => {
    const earlier = {
      note: '',
      ended: 'check-failed' as const,
      failedCheck: { command: 'pnpm test', output: 'FAIL' },
      error: null,
    };

    it('hands over when the run ends on the check the run before it ended on', () => {
      const result = { ...incomplete, failedCheck: 'pnpm test' };

      expect(handoverReason({ result, run: { ...run, earlier }, now: NOW })).toBe(
        '`pnpm test` failed twice in a row',
      );
    });

    it('keeps the run when the check is a new one', () => {
      const result = { ...incomplete, failedCheck: 'pnpm lint' };

      expect(handoverReason({ result, run: { ...run, earlier }, now: NOW })).toBeNull();
    });

    it('keeps the run on a first failure', () => {
      const result = { ...incomplete, failedCheck: 'pnpm test' };

      expect(handoverReason({ result, run, now: NOW })).toBeNull();
    });
  });

  describe('when blocked', () => {
    const result = { ...incomplete, blocked: 'Needs a token.' };

    it('hands over with fallbackOnBlocked on', () => {
      expect(
        handoverReason({
          result,
          run: { ...run, fallback: { ...FALLBACK, onBlocked: true } },
          now: NOW,
        }),
      ).toBe('it said it was blocked');
    });

    it('keeps the run with fallbackOnBlocked off', () => {
      expect(handoverReason({ result, run, now: NOW })).toBeNull();
    });
  });

  it('keeps a run that is done, or failed for another reason', () => {
    expect(handoverReason({ result: { commits: 2, completed: true }, run, now: NOW })).toBeNull();
    expect(handoverReason({ result: new Error('boom'), run, now: NOW })).toBeNull();
  });
});
