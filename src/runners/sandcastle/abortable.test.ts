import { abortable } from './abortable.ts';

describe('abortable', () => {
  it('resolves with the work when nothing aborts', async () => {
    const signal = new AbortController().signal;

    await expect(abortable({ signal, work: Promise.resolve('ok') })).resolves.toBe('ok');
  });

  it('rejects with the reason as soon as the signal aborts', async () => {
    const controller = new AbortController();
    const work = abortable({ signal: controller.signal, work: new Promise(() => {}) });

    controller.abort(new Error('Stopped with sandwright stop'));

    await expect(work).rejects.toThrow('Stopped with sandwright stop');
  });

  it('rejects at once on a signal already aborted', async () => {
    const signal = AbortSignal.abort(new Error('Budget exceeded'));

    await expect(abortable({ signal, work: Promise.resolve('ok') })).rejects.toThrow(
      'Budget exceeded',
    );
  });
});
