import { act, renderHook, waitFor } from '@testing-library/react';

import type { ToastInput } from '@/lib/run-actions';
import type { RunRecord } from '@/lib/types';
import { makeRun } from '#/test-support';
import { immediateActivity } from '@/test-support/immediate-activity';

import { useQuickActs } from './use-quick-acts';

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

const RUN = makeRun({ id: 'a', status: 'failed', error: 'boom', allowedActions: ['resolve'] });

const answer = (body: unknown) => vi.fn(() => Promise.resolve(Response.json(body)));

const setup = (runs: readonly RunRecord[] = [RUN]) => {
  const show = vi.fn<(toasts: readonly ToastInput[]) => void>();
  const hook = renderHook(
    ({ list }: { readonly list: readonly RunRecord[] }) =>
      useQuickActs({
        writer: { token: TOKEN, show, activity: immediateActivity(show) },
        runs: list,
      }),
    { initialProps: { list: runs } },
  );
  return { ...hook, show };
};

describe('useQuickActs', () => {
  it('is null when the page cannot write', () => {
    const { result } = renderHook(() =>
      useQuickActs({
        writer: { token: null, show: vi.fn(), activity: immediateActivity(vi.fn()) },
        runs: [RUN],
      }),
    );

    expect(result.current).toBeNull();
  });

  it('hides the run as soon as its action starts', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => undefined)),
    );
    const { result } = setup();

    act(() => {
      void result.current?.act({ action: 'retry', id: 'a' });
    });

    expect(result.current?.hidden.has('a')).toBe(true);
  });

  it('puts the run back with the reason when the action fails', async () => {
    vi.stubGlobal('fetch', answer({ ok: false, reason: 'a is gone.' }));
    const { result, show } = setup();

    await act(() => result.current?.act({ action: 'continue', id: 'a' }));

    expect(result.current?.hidden.has('a')).toBe(false);
    expect(result.current?.failures.get('a')).toBe('a is gone.');
    expect(show).toHaveBeenCalledWith([{ kind: 'error', text: 'a is gone.' }]);
  });

  it('sends a continue with its note', async () => {
    vi.stubGlobal('fetch', answer({ ok: true, message: 'Continued.' }));
    const { result } = setup();

    await act(() => result.current?.act({ action: 'continue', id: 'a', note: 'Use v2.' }));

    expect(fetch).toHaveBeenCalledWith(
      '/api/runs/a/continue',
      expect.objectContaining({ body: JSON.stringify({ note: 'Use v2.' }) }),
    );
  });

  it('sends a discard confirmed, and a resolve without a reason', async () => {
    vi.stubGlobal('fetch', answer({ ok: true, message: 'Done.' }));
    const { result } = setup();

    await act(() => result.current?.act({ action: 'discard', id: 'a' }));
    await act(() => result.current?.act({ action: 'resolve', id: 'a' }));

    expect(fetch).toHaveBeenCalledWith(
      '/api/runs/a/discard',
      expect.objectContaining({ body: JSON.stringify({ confirm: true }) }),
    );
    expect(fetch).toHaveBeenCalledWith(
      '/api/runs/a/resolve',
      expect.objectContaining({ body: JSON.stringify({ reason: null }) }),
    );
  });

  it('offers Undo on a resolve, which unresolves the run and shows it again', async () => {
    vi.stubGlobal('fetch', answer({ ok: true, message: 'Resolved a.' }));
    const { result, show } = setup();

    await act(() => result.current?.act({ action: 'resolve', id: 'a' }));
    const [[toast]] = show.mock.calls[0] ?? [[]];
    expect(toast).toMatchObject({ kind: 'success', text: 'Resolved a.' });
    act(() => {
      toast?.undo?.();
    });

    await waitFor(() => {
      expect(result.current?.hidden.has('a')).toBe(false);
    });
    expect(fetch).toHaveBeenLastCalledWith('/api/runs/a/unresolve', expect.anything());
  });

  it('offers no Undo on other actions', async () => {
    vi.stubGlobal('fetch', answer({ ok: true, message: 'Retrying a.' }));
    const { result, show } = setup();

    await act(() => result.current?.act({ action: 'retry', id: 'a' }));

    expect(show).toHaveBeenCalledWith([{ kind: 'success', text: 'Retrying a.' }]);
  });

  it('shows the run again once its record changes, as when it runs and fails again', async () => {
    vi.stubGlobal('fetch', answer({ ok: true, message: 'Continuing a.' }));
    const { result, rerender } = setup();
    await act(() => result.current?.act({ action: 'continue', id: 'a' }));

    rerender({ list: [{ ...RUN, status: 'running', error: null, finishedAt: null }] });

    expect(result.current?.hidden.has('a')).toBe(false);
  });
});
