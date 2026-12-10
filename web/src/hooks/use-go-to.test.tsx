import { renderHook } from '@testing-library/react';

import { useGoTo } from './use-go-to';

const press = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  document.body.dispatchEvent(event);
  return event;
};

describe('useGoTo', () => {
  it.each([
    ['r', 'runs'],
    ['p', 'projects'],
    ['a', 'attention'],
  ])('goes with G then %s', (key, target) => {
    const onGoTo = vi.fn();
    renderHook(() => {
      useGoTo(onGoTo);
    });
    press('g');
    const second = press(key);
    expect(onGoTo).toHaveBeenCalledExactlyOnceWith(target);
    expect(second.defaultPrevented).toBe(true);
  });

  it('does nothing for a key alone', () => {
    const onGoTo = vi.fn();
    renderHook(() => {
      useGoTo(onGoTo);
    });
    press('r');
    expect(onGoTo).not.toHaveBeenCalled();
  });

  it('forgets the G after another key', () => {
    const onGoTo = vi.fn();
    renderHook(() => {
      useGoTo(onGoTo);
    });
    press('g');
    press('x');
    press('r');
    expect(onGoTo).not.toHaveBeenCalled();
  });

  it('forgets the G after a second', () => {
    vi.useFakeTimers();
    const onGoTo = vi.fn();
    renderHook(() => {
      useGoTo(onGoTo);
    });
    press('g');
    vi.advanceTimersByTime(1500);
    press('r');
    expect(onGoTo).not.toHaveBeenCalled();
  });

  it('is ignored while typing in a field', () => {
    const onGoTo = vi.fn();
    renderHook(() => {
      useGoTo(onGoTo);
    });
    const input = document.createElement('input');
    document.body.append(input);
    onTestFinished(() => {
      input.remove();
    });
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }));
    expect(onGoTo).not.toHaveBeenCalled();
  });

  it('is ignored with a modifier held', () => {
    const onGoTo = vi.fn();
    renderHook(() => {
      useGoTo(onGoTo);
    });
    press('g');
    press('r', { metaKey: true });
    expect(onGoTo).not.toHaveBeenCalled();
  });
});
