import { abortable } from './abortable.ts';

describe('abortable', () => {
  it('settles with the work when the signal stays quiet', async () => {
    await expect(
      abortable({ signal: new AbortController().signal, work: Promise.resolve('done') }),
    ).resolves.toBe('done');
  });

  it('rejects as soon as the signal aborts, without waiting for the work', async () => {
    const controller = new AbortController();
    const result = abortable({ signal: controller.signal, work: new Promise<never>(() => {}) });

    controller.abort(new Error('stopped'));

    await expect(result).rejects.toThrow('stopped');
  });

  it('rejects at once when the signal already aborted', async () => {
    await expect(
      abortable({ signal: AbortSignal.abort(new Error('gone')), work: Promise.resolve(1) }),
    ).rejects.toThrow('gone');
  });
});
