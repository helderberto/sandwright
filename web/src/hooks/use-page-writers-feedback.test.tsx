import { act, renderHook } from '@testing-library/react';

import type { ActionOutcome } from '@/lib/post-action';
import { postAction } from '@/lib/post-action';

import { LOADING_DELAY_MS } from './use-toasts';
import { usePageWriters } from './use-page-writers';

vi.mock('@/lib/post-action', () => ({ postAction: vi.fn(), postEach: vi.fn() }));

const REQUEST = { action: 'continue', id: '698', body: {} } as const;

const addToken = () => {
  const meta = document.createElement('meta');
  meta.name = 'sandwright-csrf';
  meta.content = ['csrf', 'f'.repeat(24)].join('-');
  document.head.append(meta);
  onTestFinished(() => {
    meta.remove();
  });
};

const slowAnswer = () => {
  const answer = Promise.withResolvers<ActionOutcome>();
  vi.mocked(postAction).mockReturnValue(answer.promise);
  return answer;
};

describe('usePageWriters feedback', () => {
  beforeEach(() => {
    addToken();
    vi.useFakeTimers();
  });

  it('holds the action while it is in flight, and frees it when the answer arrives', async () => {
    const answer = slowAnswer();
    const { result } = renderHook(() => usePageWriters([]));

    let sent: Promise<unknown> = Promise.resolve();
    act(() => {
      sent = result.current.onAct?.(REQUEST) ?? Promise.resolve();
    });
    expect(result.current.pending.has('continue:698')).toBe(true);

    await act(async () => {
      answer.resolve({ ok: true, message: 'Continuing 698.' });
      await sent;
    });

    expect(result.current.pending.has('continue:698')).toBe(false);
  });

  it('sends one request however often the action is tapped', async () => {
    const answer = slowAnswer();
    const { result } = renderHook(() => usePageWriters([]));

    await act(async () => {
      const taps = [1, 2, 3].map(() => result.current.onAct?.(REQUEST));
      answer.resolve({ ok: true, message: 'Continuing 698.' });
      await Promise.all(taps);
    });

    expect(postAction).toHaveBeenCalledOnce();
  });

  it('shows a loading toast after a moment, then the outcome in its place', async () => {
    const answer = slowAnswer();
    const { result } = renderHook(() => usePageWriters([]));

    let sent: Promise<unknown> = Promise.resolve();
    act(() => {
      sent = result.current.onAct?.(REQUEST) ?? Promise.resolve();
      vi.advanceTimersByTime(LOADING_DELAY_MS);
    });
    expect(result.current.toaster.toasts).toMatchObject([
      { kind: 'loading', text: 'Continuing 698…' },
    ]);

    await act(async () => {
      answer.resolve({ ok: true, message: 'Continuing 698.' });
      await sent;
    });

    expect(result.current.toaster.toasts).toMatchObject([
      { kind: 'success', text: 'Continuing 698.' },
    ]);
  });

  it('shows one toast for the same refusal however often it comes', async () => {
    vi.mocked(postAction).mockResolvedValue({ ok: false, reason: '698 is already starting.' });
    const { result } = renderHook(() => usePageWriters([]));

    await act(async () => {
      await result.current.onAct?.(REQUEST);
      await result.current.onAct?.(REQUEST);
      await result.current.onAct?.(REQUEST);
    });

    expect(result.current.toaster.toasts).toHaveLength(1);
  });
});
