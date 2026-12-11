import { addToasts, MAX_TOASTS, type Toast } from './toast-list';

const toast = ({
  id,
  text,
  kind = 'success',
}: {
  readonly id: number;
  readonly text: string;
  readonly kind?: Toast['kind'];
}): Toast => ({ id, kind, text });

describe('addToasts', () => {
  it('appends new toasts', () => {
    expect(
      addToasts({ current: [toast({ id: 1, text: 'a' })], added: [toast({ id: 2, text: 'b' })] }),
    ).toEqual([toast({ id: 1, text: 'a' }), toast({ id: 2, text: 'b' })]);
  });

  it('replaces an identical toast with the new one, at the end', () => {
    const result = addToasts({
      current: [toast({ id: 1, text: 'a' }), toast({ id: 2, text: 'b' })],
      added: [toast({ id: 3, text: 'a' })],
    });

    expect(result).toEqual([toast({ id: 2, text: 'b' }), toast({ id: 3, text: 'a' })]);
  });

  it('keeps toasts of another kind with the same text', () => {
    const result = addToasts({
      current: [toast({ id: 1, text: 'a', kind: 'error' })],
      added: [toast({ id: 2, text: 'a' })],
    });

    expect(result).toHaveLength(2);
  });

  it('drops identical toasts within one batch', () => {
    const result = addToasts({
      current: [],
      added: [
        toast({ id: 1, text: 'a', kind: 'error' }),
        toast({ id: 2, text: 'a', kind: 'error' }),
      ],
    });

    expect(result).toEqual([toast({ id: 1, text: 'a', kind: 'error' })]);
  });

  it('keeps only the newest toasts', () => {
    const current = Array.from({ length: MAX_TOASTS }, (_, id) => toast({ id, text: `t${id}` }));

    const result = addToasts({ current, added: [toast({ id: 9, text: 'new' })] });

    expect(result.map((each) => each.id)).toEqual([1, 2, 9]);
  });

  it('replaces a toast in place', () => {
    const result = addToasts({
      current: [toast({ id: 1, text: 'loading', kind: 'loading' }), toast({ id: 2, text: 'b' })],
      added: [toast({ id: 3, text: 'done' })],
      replacing: 1,
    });

    expect(result).toEqual([toast({ id: 3, text: 'done' }), toast({ id: 2, text: 'b' })]);
  });

  it('removes the replaced toast when nothing replaces it', () => {
    const result = addToasts({
      current: [toast({ id: 1, text: 'loading', kind: 'loading' })],
      added: [],
      replacing: 1,
    });

    expect(result).toEqual([]);
  });

  it('appends when the replaced toast is gone', () => {
    const result = addToasts({
      current: [toast({ id: 2, text: 'b' })],
      added: [toast({ id: 3, text: 'done' })],
      replacing: 1,
    });

    expect(result).toEqual([toast({ id: 2, text: 'b' }), toast({ id: 3, text: 'done' })]);
  });
});
