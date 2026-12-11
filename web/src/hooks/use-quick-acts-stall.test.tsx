import { act, renderHook } from '@testing-library/react';

import type { ActionOutcome } from '@/lib/post-action';
import { postAction } from '@/lib/post-action';
import { makeRun } from '#/test-support';
import { immediateActivity } from '@/test-support/immediate-activity';

import { STALL_MS, useQuickActs } from './use-quick-acts';

vi.mock('@/lib/post-action', () => ({ postAction: vi.fn() }));

const RUN = makeRun({ id: 'a', status: 'failed', error: 'boom', allowedActions: ['continue'] });

const setup = () =>
  renderHook(() =>
    useQuickActs({
      writer: { token: 'token', show: vi.fn(), activity: immediateActivity(vi.fn()) },
      runs: [RUN],
    }),
  );

const went: ActionOutcome = { ok: true, message: 'Continuing a.' };

describe('useQuickActs, a run that never starts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(postAction).mockResolvedValue(went);
  });

  it('keeps the run hidden before the minute is up', async () => {
    const { result } = setup();
    await act(() => result.current?.act({ action: 'continue', id: 'a' }));

    act(() => {
      vi.advanceTimersByTime(STALL_MS - 1);
    });

    expect(result.current?.hidden.has('a')).toBe(true);
    expect(result.current?.stalled.has('a')).toBe(false);
  });

  it('shows the run again, as still waiting, when its record has not changed in a minute', async () => {
    const { result } = setup();
    await act(() => result.current?.act({ action: 'continue', id: 'a' }));

    act(() => {
      vi.advanceTimersByTime(STALL_MS);
    });

    expect(result.current?.hidden.has('a')).toBe(false);
    expect(result.current?.stalled.has('a')).toBe(true);
  });

  it('never shows it as stalled when the action was refused', async () => {
    vi.mocked(postAction).mockResolvedValue({ ok: false, reason: 'a is gone.' });
    const { result } = setup();
    await act(() => result.current?.act({ action: 'continue', id: 'a' }));

    act(() => {
      vi.advanceTimersByTime(STALL_MS);
    });

    expect(result.current?.stalled.has('a')).toBe(false);
  });
});
