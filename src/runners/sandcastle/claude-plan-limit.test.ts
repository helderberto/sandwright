import { PlanLimitError } from '#/shared';
import { asPlanLimit, claudePlanLimit } from './claude-plan-limit.ts';

const now = new Date('2026-12-07T15:20:00.000Z');
const exited = (text: string) => `claude exited with code 1:\n${text}`;

describe('asPlanLimit', () => {
  it('turns an agent error at the plan limit into a PlanLimitError', () => {
    const error = asPlanLimit({ error: new Error(exited('Claude AI usage limit reached')), now });
    expect(error).toBeInstanceOf(PlanLimitError);
    expect(error).toMatchObject({ resetAt: null });
  });

  it('passes any other error through', () => {
    const error = new Error(exited('API Error: 529 Overloaded'));
    expect(asPlanLimit({ error, now })).toBe(error);
  });
});

describe('claudePlanLimit', () => {
  it('reads the reset time from the epoch Claude Code prints after the limit', () => {
    expect(
      claudePlanLimit({ text: exited('Claude AI usage limit reached|1796667600'), now }),
    ).toEqual({ resetAt: '2026-12-07T18:20:00.000Z' });
  });

  it('reads a reset hour in the time zone the message names', () => {
    expect(
      claudePlanLimit({
        text: exited("You've hit your limit · resets 6pm (Europe/Lisbon)"),
        now,
      }),
    ).toEqual({ resetAt: '2026-12-07T18:00:00.000Z' });
  });

  it('reads an hour and minutes in the local zone when the message names none', () => {
    expect(
      claudePlanLimit({
        text: exited('5-hour limit reached ∙ resets 7:30pm'),
        now,
        localZone: 'America/New_York',
      }),
    ).toEqual({ resetAt: '2026-12-08T00:30:00.000Z' });
  });

  it('takes tomorrow when the hour has already passed today', () => {
    expect(
      claudePlanLimit({
        text: exited('Claude usage limit reached. Your limit will reset at 9am (UTC).'),
        now,
      }),
    ).toEqual({ resetAt: '2026-12-08T09:00:00.000Z' });
  });

  it('reads a weekly reset with its date', () => {
    expect(
      claudePlanLimit({
        text: exited('Weekly limit reached ∙ resets Dec 9, 10am (UTC)'),
        now,
      }),
    ).toEqual({ resetAt: '2026-12-09T10:00:00.000Z' });
  });

  it('detects a limit without a reset time', () => {
    expect(claudePlanLimit({ text: exited('Claude AI usage limit reached'), now })).toEqual({
      resetAt: null,
    });
  });

  it.each([
    'API Error: 529 Overloaded',
    'API Error: 429 {"type":"error","error":{"type":"rate_limit_error"}}',
    'Error: ENOENT: no such file or directory',
    'Agent idle for 1800 seconds — no output received.',
  ])('ignores an ordinary error: %s', (text) => {
    expect(claudePlanLimit({ text: exited(text), now })).toBeNull();
  });
});
