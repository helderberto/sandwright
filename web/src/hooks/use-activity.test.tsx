import { act, renderHook } from '@testing-library/react';

import type { ToastInput } from '@/lib/run-actions';

import { useActivity } from './use-activity';

const setup = () => {
  const settle = vi.fn<(toasts: readonly ToastInput[]) => void>();
  const loading = vi.fn(() => settle);
  return { ...renderHook(() => useActivity(loading)), settle, loading };
};

const deferred = () => {
  const resolvers: ((value: string) => void)[] = [];
  const promise = new Promise<string>((resolve) => {
    resolvers.push(resolve);
  });
  return { promise, resolve: (value: string) => resolvers[0]?.(value) };
};

const toasts = (result: string): readonly ToastInput[] => [{ kind: 'success', text: result }];

describe('useActivity', () => {
  it('holds its keys while the task is in flight, and frees them after', async () => {
    const { result } = setup();
    const work = deferred();

    let running: Promise<string | null> = Promise.resolve(null);
    act(() => {
      running = result.current.run({
        keys: ['continue:a'],
        text: 'Continuing a…',
        task: () => work.promise,
        toasts,
      });
    });
    expect(result.current.pending.has('continue:a')).toBe(true);

    await act(async () => {
      work.resolve('done');
      await running;
    });

    expect(result.current.pending.has('continue:a')).toBe(false);
  });

  it('sends no second request for work in flight', async () => {
    const { result } = setup();
    const work = deferred();
    const task = vi.fn(() => work.promise);

    const answers: (string | null)[] = [];
    await act(async () => {
      const first = result.current.run({ keys: ['continue:a'], text: 'x', task, toasts });
      answers.push(await result.current.run({ keys: ['continue:a'], text: 'x', task, toasts }));
      work.resolve('done');
      answers.push(await first);
    });

    expect(task).toHaveBeenCalledOnce();
    expect(answers).toEqual([null, 'done']);
  });

  it('refuses work that shares any key with work in flight', async () => {
    const { result } = setup();
    const work = deferred();

    await act(async () => {
      const first = result.current.run({
        keys: ['continue:a', 'continue:b'],
        text: 'x',
        task: () => work.promise,
        toasts,
      });
      const second = await result.current.run({
        keys: ['continue:b'],
        text: 'x',
        task: () => Promise.resolve('no'),
        toasts,
      });
      work.resolve('done');
      await first;
      expect(second).toBeNull();
    });
  });

  it('settles the loading toast with the outcome', async () => {
    const { result, settle, loading } = setup();

    await act(() =>
      result.current.run({
        keys: ['a'],
        text: 'Continuing a…',
        task: () => Promise.resolve('done'),
        toasts,
      }),
    );

    expect(loading).toHaveBeenCalledWith('Continuing a…');
    expect(settle).toHaveBeenCalledWith([{ kind: 'success', text: 'done' }]);
  });

  it('frees its keys and clears the loading toast when the task throws', async () => {
    const { result, settle } = setup();

    await act(async () => {
      await result.current
        .run({ keys: ['a'], text: 'x', task: () => Promise.reject(new Error('boom')), toasts })
        .catch(() => null);
    });

    expect(settle).toHaveBeenCalledWith([]);
    expect(result.current.pending.size).toBe(0);
  });
});
